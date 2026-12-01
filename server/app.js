// Tickbox Cloud API.
//   GET  /v1/node                    who this node is, its rate and workers (public)
//   GET  /v1/account                 your balance and recent sessions (signed)
//   POST /v1/sessions                open a sandbox; the budget is held from your balance (signed)
//   POST /v1/sessions/:id/exec       run a command in it, output streamed as NDJSON (signed, owner)
//   POST /v1/sessions/:id/stop       close it: pay the seconds used, refund the rest, get the receipt (signed, owner)
//   GET  /v1/sessions/:id            status, and the receipt once closed (signed, owner)
//   GET  /v1/receipts/:id            a closed session's signed receipt (public: receipts are made to be checked)
import { createServer } from "node:http";
import { randomBytes, createHash, createPublicKey } from "node:crypto";
import { signReceipt, nodeId } from "../src/receipt.js";
import { toMicro, fromMicro, billedSeconds } from "../src/index.js";
import { makeVerifier, grantOf, verifyGrant } from "../src/auth.js";
import { merkleRoot, merkleProof } from "../src/merkle.js";

const MAX_BODY = 64 * 1024;
const MAX_EXEC_BODY = 1024 * 1024;     // room for 512 KB of files, base64-encoded
const MAX_FILES_BYTES = 512 * 1024;    // files sent in with one exec, decoded
const MAX_OUTPUTS = 16, MAX_OUTPUT_BYTES = 1024 * 1024; // files read back after one exec
const SAFE_PATH = /^[A-Za-z0-9._\- ]+(\/[A-Za-z0-9._\- ]+)*$/;
const shq = (s) => "'" + s.replace(/'/g, "'\\''") + "'";
// A path inside /work: relative, no "..", no empty segments. Files are moved by commands run inside the sandbox,
// never by the node touching the box folder, so a symlink planted by session code cannot reach the host.
const workPath = (p) => {
  if (typeof p !== "string" || p.length > 200 || !SAFE_PATH.test(p) || p.split("/").some((x) => x === "." || x === ".."))
    throw http(400, `bad file path ${JSON.stringify(String(p).slice(0, 80))}: use a relative path inside /work`);
  return p;
};
function parseFiles(v) {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > 64) throw http(400, "files must be a list of at most 64 { path, data } entries");
  let total = 0;
  return v.map((f) => {
    const path = workPath(f?.path);
    if (typeof f.data !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(f.data)) throw http(400, `file ${path}: data must be base64`);
    const buf = Buffer.from(f.data, "base64");
    if ((total += buf.length) > MAX_FILES_BYTES) throw http(413, `files are above ${MAX_FILES_BYTES / 1024} KB per call`);
    return { path, buf };
  });
}
function parseOutputs(v) {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > MAX_OUTPUTS) throw http(400, `outputs must be a list of at most ${MAX_OUTPUTS} paths`);
  return v.map(workPath);
}
const BODY_TIMEOUT_MS = 15_000; // a request body that has not arrived by then is dropped, so slow senders cannot hold connections open

export function createApp({ ledger, runner, key, trial = null, rate = "0.0004", maxSessions = 20, maxPerAccount = 3, idleSeconds = 300,
  maxBudget = "10", minBudget = "0.0004", currency = "USDG", deposit = null, allowed = null, rateLimit = 240, cors = "*", anchor = null, log = () => {} }) {
  // anchor: { chainId, contract, explorer, everySeconds } describes where batch roots are published (null: roots are still made, shown as pending)
  // rateLimit: requests per minute per client address (0 turns it off)
  // allowed: null = public node; otherwise a function(account) -> bool, and only those accounts may open sessions
  const rateM = toMicro(rate), maxBudgetM = toMicro(maxBudget), minBudgetM = toMicro(minBudget);
  const check = makeVerifier();
  const live = new Map(); // session id -> { row, box, execs, hash, running, timers, maxSeconds }

  async function close(id, status) {
    const s = live.get(id);
    if (!s || s.closing) return s?.closing;
    s.closing = (async () => {
      clearTimeout(s.expiry); clearTimeout(s.idle);
      s.running?.kill();
      if (s.running) await s.running.done.catch(() => {});
      const closed = Date.now();
      const seconds = Math.min(billedSeconds(closed - s.row.opened), s.maxSeconds);
      const budget = BigInt(s.row.budget), paid = BigInt(seconds) * rateM > budget ? budget : BigInt(seconds) * rateM;
      const receipt = signReceipt({
        v: 1, mode: "cloud", session: id, account: s.row.account, ...(s.row.key ? { key: s.row.key } : {}), worker: s.row.worker, image: s.box?.image ?? null,
        opened: new Date(s.row.opened).toISOString(), closed: new Date(closed).toISOString(), seconds,
        rate: fromMicro(rateM, 6) + ` ${currency}/s`, budget: fromMicro(budget, 6) + ` ${currency}`,
        paid: fromMicro(paid, 6) + ` ${currency}`, refund: fromMicro(budget - paid, 6) + ` ${currency}`,
        status, settlement: "ledger", execs: s.execs, output: "sha256:" + s.hash.digest("hex"),
      }, key);
      ledger.closeSession(id, { closed, seconds, paid, status, receipt: JSON.stringify(receipt) });
      if (s.box) await runner.destroy(s.box);
      live.delete(id);
      log(`close ${id.slice(0, 10)} ${status} ${seconds}s paid ${fromMicro(paid, 6)}`);
      return receipt;
    })();
    return s.closing;
  }
  // idle means no command running and none sent for idleSeconds; a long command keeps its session open until the budget ends
  const touch = (s) => { clearTimeout(s.idle); s.idle = setTimeout(() => (s.running ? touch(s) : close(s.row.id, "idle_timeout")), idleSeconds * 1000); s.idle.unref?.(); };

  // Sessions left open by a crash are closed without charge: the node can't prove how long they ran.
  async function recover() {
    const swept = await runner.sweep();
    let n = 0;
    for (const row of ledger.openSessions()) {
      const receipt = signReceipt({ v: 1, mode: "cloud", session: row.id, account: row.account, ...(row.key ? { key: row.key } : {}), worker: row.worker, image: null,
        opened: new Date(row.opened).toISOString(), closed: new Date().toISOString(), seconds: 0,
        rate: fromMicro(BigInt(row.rate), 6) + ` ${currency}/s`, budget: fromMicro(BigInt(row.budget), 6) + ` ${currency}`,
        paid: `0.000000 ${currency}`, refund: fromMicro(BigInt(row.budget), 6) + ` ${currency}`, status: "interrupted", settlement: "ledger",
        execs: [], output: null }, key);
      ledger.closeSession(row.id, { closed: Date.now(), seconds: 0, paid: 0n, status: "interrupted", receipt: JSON.stringify(receipt) });
      n++;
    }
    return { swept, refunded: n };
  }

  // free trial: a new account's first visit credits a small budget once, so anyone can run a real cloud session before funding
  // the salt that hides client addresses is kept in the ledger, so the per-address limit survives a restart
  const salt = ledger.meta("trial_salt") ?? (() => { const v = randomBytes(16).toString("hex"); ledger.setMeta("trial_salt", v); return v; })();
  const grant = (acct, req) => {
    if (!trial || acct.balance > 0n || acct.held > 0n) return 0n;
    const client = createHash("sha256").update(salt + clientOf(req)).digest("hex").slice(0, 16);
    const got = ledger.trial(acct.id, trial.amount, client, trial);
    if (got) log(`trial ${fromMicro(got, 6)} to ${acct.id.slice(0, 10)}`);
    return got;
  };

  // Who pays for a request. A sub-key (registered by an account for one of its agents) spends from its parent's balance,
  // within the key's own limit, expiry and workers; it cannot see or manage the parent account.
  function actorOf(who) {
    const k = ledger.key(who.account);
    if (!k) return { payer: who.account, key: null };
    if (k.revoked) throw http(403, "this key was revoked by its account");
    if (k.expires && k.expires <= Date.now()) throw http(403, "this key has expired");
    return { payer: k.parent, key: k };
  }
  const mayTouch = (row, who) => row && (row.account === who.account || (row.key && row.key === who.account));
  const keyView = (k) => {
    const budget = BigInt(k.budget), spent = BigInt(k.spent), held = BigInt(k.held);
    return { key: k.id, label: k.label, budget: fromMicro(budget, 6), spent: fromMicro(spent, 6), held: fromMicro(held, 6),
      left: fromMicro(budget - spent - held, 6), workers: k.workers ? k.workers.split(",") : null,
      expires: k.expires ? new Date(k.expires).toISOString() : null, created: new Date(k.created).toISOString(),
      status: k.revoked ? "revoked" : k.expires && k.expires <= Date.now() ? "expired" : "active" };
  };
  const anchorView = (a) => a && ({ n: a.n, root: a.root, receipts: a.count, created: new Date(a.created).toISOString(),
    status: a.tx ? "on-chain" : "pending", ...(a.tx ? { tx: a.tx, block: a.block, chainId: a.chain } : {}),
    ...(a.tx && anchor?.explorer ? { url: `${anchor.explorer}/tx/${a.tx}` } : {}) });

  const routes = [
    ["GET", /^\/v1\/node$/, false, async () => ({ node: { id: key.id, pub: key.pub }, rate: fromMicro(rateM, 6), currency, deposit,
      unit: "second", workers: Object.keys(runner.images), runner: runner.kind, sandbox: runner.runtime === "runsc" ? "gvisor" : (runner.runtime || runner.kind), minBudget: fromMicro(minBudgetM, 6), maxBudget: fromMicro(maxBudgetM, 6),
      idleSeconds, settlement: "ledger", access: allowed ? "private" : "public", subkeys: true,
      anchor: anchor ? { chainId: anchor.chainId ?? null, contract: anchor.contract ?? null, rpc: anchor.rpc ?? null, everySeconds: anchor.everySeconds ?? null, explorer: anchor.explorer ?? null } : null,
      trial: trial ? { amount: fromMicro(trial.amount, 6), note: "credited once to a new account on its first request" } : null })],

    ["GET", /^\/v1\/stats$/, false, async () => {
      const st = ledger.stats();
      return { node: key.id, currency, sessions: st.sessions, seconds: st.seconds, paid: fromMicro(st.paid, 6), accounts: st.accounts,
        deposits: st.deposits, deposited: fromMicro(st.deposited, 6),
        recent: st.recent.map((r) => ({ session: r.id, worker: r.worker, seconds: r.seconds, paid: fromMicro(BigInt(r.paid ?? 0), 6), closed: new Date(r.closed).toISOString(), receipt: `/v1/receipts/${r.id}` })) };
    }],

    ["GET", /^\/v1\/account$/, true, async ({ who, req }) => {
      const act = actorOf(who);
      if (act.key) {
        const parent = ledger.account(act.payer), k = keyView(act.key);
        const avail = parent ? (parent.balance < toMicro(k.left) ? parent.balance : toMicro(k.left)) : 0n;
        return { account: act.payer, subkey: k, currency, balance: fromMicro(avail, 6), held: k.held, trial: null, deposits: [],
          sessions: ledger.sessions(act.payer, 50).filter((s) => ledger.session(s.id)?.key === act.key.id).slice(0, 10)
            .map((s) => ({ ...s, paid: s.paid == null ? null : fromMicro(BigInt(s.paid), 6) })) };
      }
      let a = ledger.ensure(who.account, who.pub);
      const trialed = grant(a, req); if (trialed) a = ledger.account(a.id);
      return { account: a.id, currency, balance: fromMicro(a.balance, 6), held: fromMicro(a.held, 6), trial: trialed ? fromMicro(trialed, 6) : null,
        deposits: ledger.deposits(a.id, 10).map((d) => ({ amount: fromMicro(BigInt(d.amount), 6), tx: d.tx, block: d.block, at: new Date(d.at).toISOString() })), sessions: ledger.sessions(a.id, 10)
        .map((s) => ({ ...s, paid: s.paid == null ? null : fromMicro(BigInt(s.paid), 6) })) };
    }],

    ["POST", /^\/v1\/sessions$/, true, async ({ who, body, req }) => {
      const worker = String(body.worker ?? "shell");
      let budget;
      try { budget = body.budget != null ? toMicro(body.budget) : body.seconds != null ? BigInt(Math.floor(Number(body.seconds))) * rateM : toMicro("0.24"); }
      catch (e) { throw http(400, e.message); }
      if (budget < minBudgetM) throw http(400, `budget is below the minimum of ${fromMicro(minBudgetM, 6)} ${currency}`);
      if (budget > maxBudgetM) throw http(400, `budget is above the maximum of ${fromMicro(maxBudgetM, 6)} ${currency} per session`);
      if (!Object.hasOwn(runner.images, worker)) throw http(400, `unknown worker "${worker}" (have: ${Object.keys(runner.images).join(", ")})`);
      if (live.size >= maxSessions) throw http(503, "this node is full, try again shortly");
      const act = actorOf(who);
      if (act.key?.workers && !act.key.workers.split(",").includes(worker)) throw http(403, `this key may only use: ${act.key.workers.split(",").join(", ")}`);
      if (allowed && !allowed(act.payer)) throw http(403, `this node is private: ask its operator to allow account ${act.payer}`);
      const acct = act.key ? ledger.account(act.payer) : ledger.ensure(who.account, who.pub);
      if (!act.key) {
        grant(acct, req);
        // a budget above what the account holds is lowered to what it holds (whole seconds), so a first run on the free
        // trial works with the CLI's default budget. The budget is a ceiling: lowering it never charges more.
        const room = ((ledger.account(acct.id)?.balance ?? 0n) / rateM) * rateM;
        if (budget > room && room >= minBudgetM) budget = room;
      }
      // one open session per account, and one per sub-key: each agent gets its own slot
      if (ledger.countOpenFor(acct.id, act.key?.id) >= maxPerAccount) throw http(429, maxPerAccount === 1 ? `you already have a session open; close it first (one per ${act.key ? "key" : "account"})` : `at most ${maxPerAccount} open sessions per ${act.key ? "key" : "account"}`);
      const id = "0x" + randomBytes(32).toString("hex");
      const maxSeconds = Number(budget / rateM);
      const row = ledger.openSession({ id, account: acct.id, worker, rate: rateM, budget, opened: Date.now(), key: act.key?.id ?? null });
      const s = { row, box: null, execs: [], hash: createHash("sha256"), running: null, maxSeconds };
      live.set(id, s);
      try { s.box = await runner.create(id, worker); }
      catch (e) { await close(id, "failed"); throw http(e.status ?? 500, "could not start the sandbox: " + e.message); }
      // the clock started when the funds were held; the sandbox start-up is billed like any other second
      s.expiry = setTimeout(() => close(id, "budget_exhausted"), Math.max(0, row.opened + maxSeconds * 1000 - Date.now())); s.expiry.unref?.();
      touch(s);
      log(`open ${id.slice(0, 10)} ${worker} budget ${fromMicro(budget, 6)} acct ${acct.id.slice(0, 10)}`);
      return { session: id, currency, worker, image: s.box.image, rate: fromMicro(rateM, 6), budget: fromMicro(budget, 6), maxSeconds,
        opened: new Date(row.opened).toISOString(), node: key.id };
    }],

    ["POST", /^\/v1\/sessions\/(0x[0-9a-f]{64})\/exec$/, true, MAX_EXEC_BODY, async ({ who, body, m, res }) => {
      const s = owned(m[1], who);
      if (s.running) throw http(409, "a command is already running in this session");
      const cmd = String(body.cmd ?? "");
      if (!cmd || cmd.length > 8192) throw http(400, "cmd must be a non-empty string of at most 8192 characters");
      const files = parseFiles(body.files), outputs = parseOutputs(body.outputs);
      touch(s);
      res.writeHead(200, { "content-type": "application/x-ndjson", "cache-control": "no-store", "x-accel-buffering": "no" });
      for (const f of files) {
        const w = await step(s, `mkdir -p -- "$(dirname -- ${shq(f.path)})" && cat > ${shq(f.path)}`, { input: f.buf.length ? f.buf : Buffer.from("") });
        if (w.code !== 0) {
          res.end(JSON.stringify({ t: "exit", code: w.code ?? 1, signal: w.signal, error: `could not write ${f.path}: ${w.err.trim().slice(0, 200)}` }) + "\n");
          touch(s);
          return STREAMED;
        }
      }
      // a reader that does not keep up pauses the command instead of piling its output up in the node's memory
      let waiting = false;
      const send = (o) => {
        if (res.writableEnded) return;
        if (!res.write(JSON.stringify(o) + "\n") && !waiting && s.running?.pause) {
          waiting = true; s.running.pause();
          res.once("drain", () => { waiting = false; s.running?.resume?.(); });
        }
      };
      const t0 = Date.now();
      s.running = runner.exec(s.box, cmd, { onData: (k, b) => { s.hash.update(b); send({ t: k, d: b.toString("base64") }); } });
      res.on("close", () => { if (!res.writableFinished) s.running?.kill(); });
      const r = await s.running.done;
      s.running = null;
      s.execs.push({ cmd, code: r.code, signal: r.signal });
      const ms = Date.now() - t0;
      for (const p of outputs) {
        if (s.closing || !live.has(m[1]) || res.writableEnded) break;
        const o = await step(s, `cat -- ${shq(p)}`, { limit: MAX_OUTPUT_BYTES });
        send(o.code === 0 || o.truncated
          ? { t: "file", path: p, d: o.out.toString("base64"), size: o.out.length, truncated: o.truncated }
          : { t: "file", path: p, error: o.err.trim().slice(0, 200) || "could not read the file" });
      }
      touch(s);
      send({ t: "exit", code: r.code, signal: r.signal, ms, ...(s.closing || !live.has(m[1]) ? { closed: true } : {}) });
      res.end();
      return STREAMED;
    }],

    ["POST", /^\/v1\/sessions\/(0x[0-9a-f]{64})\/stop$/, true, async ({ who, m }) => {
      const row = ledger.session(m[1]);
      if (!mayTouch(row, who)) throw http(404, "no such session");
      if (row.status !== "open") return { receipt: JSON.parse(row.receipt) };
      return { receipt: await close(m[1], "completed") };
    }],

    ["GET", /^\/v1\/sessions\/(0x[0-9a-f]{64})$/, true, async ({ who, m }) => {
      const row = ledger.session(m[1]);
      if (!mayTouch(row, who)) throw http(404, "no such session");
      const s = live.get(m[1]);
      return { session: row.id, status: row.status, worker: row.worker, opened: new Date(row.opened).toISOString(),
        elapsed: s ? Math.floor((Date.now() - row.opened) / 1000) : row.seconds, maxSeconds: s?.maxSeconds ?? null,
        receipt: row.receipt ? JSON.parse(row.receipt) : null };
    }],

    ["GET", /^\/v1\/receipts\/(0x[0-9a-f]{64})$/, false, async ({ m }) => {
      const row = ledger.session(m[1]);
      if (!row?.receipt) throw http(404, "no receipt for that session (it may still be open)");
      return JSON.parse(row.receipt);
    }],

    // Merkle proof that a receipt is in an anchored batch (public). Recompute the root from the receipt and this path,
    // then compare it with the root the node published on chain.
    ["GET", /^\/v1\/receipts\/(0x[0-9a-f]{64})\/proof$/, false, async ({ m }) => {
      const row = ledger.session(m[1]);
      if (!row?.receipt) throw http(404, "no receipt for that session (it may still be open)");
      if (row.anchor == null) return { session: row.id, status: "unanchored", note: "the receipt goes into the next batch" };
      const a = ledger.anchor(row.anchor);
      return { session: row.id, index: row.leaf, proof: merkleProof(ledger.batchReceipts(a.n), row.leaf), anchor: anchorView(a),
        ...(anchor?.contract ? { contract: anchor.contract } : {}) };
    }],

    ["GET", /^\/v1\/anchors$/, false, async () => ({ chainId: anchor?.chainId ?? null, contract: anchor?.contract ?? null, anchors: ledger.anchors(20).map(anchorView) })],

    // Sub-keys: an account registers a key for one of its agents, with a spending limit, an expiry and allowed workers.
    // The key's holder signs the grant too, so nobody can bind someone else's key to their account.
    ["POST", /^\/v1\/keys$/, true, async ({ who, body }) => {
      if (ledger.key(who.account)) throw http(403, "a sub-key cannot make more keys");
      const parent = ledger.ensure(who.account, who.pub);
      let pub, kid;
      try {
        const k = createPublicKey({ key: Buffer.from(String(body.pub ?? ""), "base64"), format: "der", type: "spki" });
        if (k.asymmetricKeyType !== "ed25519") throw new Error();
        pub = String(body.pub); kid = nodeId(pub);
      } catch { throw http(400, "pub must be an ed25519 public key (spki, base64)"); }
      if (kid === parent.id) throw http(400, "an account cannot be its own sub-key");
      let budget;
      try { budget = toMicro(body.budget); } catch (e) { throw http(400, "budget: " + e.message); }
      if (budget <= 0n) throw http(400, "budget must be above zero");
      const expires = body.expires == null ? null : Date.parse(body.expires);
      if (body.expires != null && !(expires > Date.now())) throw http(400, "expires must be a date in the future (ISO 8601)");
      const workers = body.workers == null ? null : [].concat(body.workers).map(String);
      if (workers && (!workers.length || workers.some((w) => !Object.hasOwn(runner.images, w)))) throw http(400, `workers must be some of: ${Object.keys(runner.images).join(", ")}`);
      const label = body.label == null ? null : String(body.label).slice(0, 64);
      const g = grantOf({ parent: parent.id, key: kid, budget: fromMicro(budget, 6), expires: expires ? new Date(expires).toISOString() : null, workers, label });
      if (!verifyGrant(g, pub, body.sig)) throw http(400, "sig must be the new key's signature over the grant (see tickbox keys create)");
      const row = ledger.addKey({ id: kid, parent: parent.id, pub, label, budget, workers: workers?.join(",") ?? null, expires });
      log(`key ${kid.slice(0, 10)} for ${parent.id.slice(0, 10)} budget ${fromMicro(budget, 6)}`);
      return keyView(row);
    }],

    ["GET", /^\/v1\/keys$/, true, async ({ who }) => {
      if (ledger.key(who.account)) throw http(403, "a sub-key cannot list keys");
      return { account: who.account, keys: ledger.keys(who.account).map(keyView) };
    }],

    ["POST", /^\/v1\/keys\/(0x[0-9a-f]{40})\/revoke$/, true, async ({ who, m }) => {
      const k = ledger.key(m[1]);
      if (!k || k.parent !== who.account) throw http(404, "no such key on this account");
      ledger.revokeKey(k.id, who.account);
      for (const id of ledger.openSessionsOfKey(k.id)) await close(id, "key_revoked");
      return keyView(ledger.key(k.id));
    }],
  ];

  // A helper command inside the sandbox (moving files in or out). Its output is not part of the receipt's output hash.
  async function step(s, cmd, { input, limit = 0 } = {}) {
    const out = [], err = []; let n = 0, truncated = false, errN = 0;
    s.running = runner.exec(s.box, cmd, { input, onData: (k, b) => {
      if (k === "stderr") { if (errN < 4096) { err.push(b); errN += b.length; } return; }
      if (truncated) return;
      if (limit && n + b.length > limit) { out.push(b.subarray(0, limit - n)); n = limit; truncated = true; s.running?.kill(); return; }
      out.push(b); n += b.length;
    } });
    const r = await s.running.done;
    s.running = null;
    return { ...r, out: Buffer.concat(out), err: Buffer.concat(err).toString(), truncated };
  }

  function owned(id, who) {
    const s = live.get(id);
    if (!s || !mayTouch(s.row, who)) {
      const row = ledger.session(id);
      if (mayTouch(row, who)) throw http(409, `session is ${row.status}`);
      throw http(404, "no such session");
    }
    if (s.closing) throw http(409, "session is closing");
    return s;
  }

  // per-address request budget. Behind the local reverse proxy every request comes from loopback,
  // so the first X-Forwarded-For hop is used then, and only then.
  const hits = new Map();
  const sweep = setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, 60_000); sweep.unref();
  const clientOf = (req) => {
    const ra = req.socket.remoteAddress || "";
    const loop = ra === "127.0.0.1" || ra === "::1" || ra === "::ffff:127.0.0.1";
    const fwd = loop ? String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() : "";
    return fwd || ra;
  };
  const limited = (req) => {
    if (!rateLimit) return false;
    const k = clientOf(req), now = Date.now();
    let h = hits.get(k);
    if (!h || h.reset < now) { h = { n: 0, reset: now + 60_000 }; hits.set(k, h); }
    return ++h.n > rateLimit;
  };

  const server = createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    // browsers call the API directly (play, scan, landing); auth is the request signature, never cookies
    if (cors) {
      res.setHeader("access-control-allow-origin", cors);
      res.setHeader("access-control-expose-headers", "retry-after");
      if (req.method === "OPTIONS") {
        res.writeHead(204, { "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-max-age": "600",
          "access-control-allow-headers": "content-type, x-tickbox-key, x-tickbox-ts, x-tickbox-nonce, x-tickbox-sig" });
        res.end(); req.resume(); return;
      }
    }
    if (limited(req)) { res.setHeader("retry-after", "60"); json(res, 429, { error: "too many requests, slow down" }); req.resume(); return; }
    let matched;
    for (const r of routes) { const m = r[0] === req.method && path.match(r[1]); if (m) { matched = [r, m]; break; } }
    try {
      if (!matched) throw http(404, "not found");
      const [route, m] = matched;
      const signed = route[2], fn = route[route.length - 1];
      const raw = await readBody(req, route.length === 5 ? route[3] : MAX_BODY);
      let who = null;
      if (signed) { who = check(req, raw); if (who.error) throw http(401, who.error); }
      let body = {};
      if (raw.length) { try { body = JSON.parse(raw); } catch { throw http(400, "body must be JSON"); } }
      const out = await fn({ who, body, m, req, res });
      if (out !== STREAMED) json(res, 200, out);
    } catch (e) {
      if (res.headersSent) { res.end(); return; }
      if (!e.status) log("error " + (e.stack || e.message));
      json(res, e.status ?? 500, { error: e.status ? e.message : "internal error" });
    }
  });
  server.requestTimeout = 0; // exec streams can run as long as the session's budget allows
  server.headersTimeout = 15_000;

  // Seals the receipts closed since the last batch into the next anchor batch (its root is published on chain afterwards).
  const seal = () => anchorView(ledger.makeBatch(merkleRoot));

  return { server, recover, close, live, seal, async shutdown() { for (const id of [...live.keys()]) await close(id, "node_shutdown"); } };
}

const STREAMED = Symbol("streamed");
const http = (status, message) => Object.assign(new Error(message), { status });
const json = (res, status, o) => { const b = JSON.stringify(o, (k, v) => (typeof v === "bigint" ? v.toString() : v)); res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(b); };
function readBody(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const parts = []; let n = 0;
    const timer = setTimeout(() => { reject(http(408, "request body took too long")); req.destroy(); }, BODY_TIMEOUT_MS); timer.unref?.();
    req.on("data", (b) => { n += b.length; if (n > limit) { clearTimeout(timer); reject(http(413, "body too large")); req.destroy(); } else parts.push(b); });
    req.on("end", () => { clearTimeout(timer); resolve(Buffer.concat(parts).toString("utf8")); });
    req.on("error", (e) => { clearTimeout(timer); reject(e); });
    req.on("close", () => clearTimeout(timer));
  });
}
