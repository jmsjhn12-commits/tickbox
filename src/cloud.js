// Tickbox Cloud client: every request is signed with your local ed25519 key (~/.tickbox/node.key).
// That key is your account; there are no API keys. Fund it by giving the node operator your account id.
import { mkdirSync, writeFileSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { clientKey, home, verifyReceipt, newKeyFile } from "./receipt.js";
import { signRequest, grantOf, signGrant } from "./auth.js";

// Used when you pass a bare --cloud and TICKBOX_CLOUD is not set: the public node at tickbox.cloud. Pass --cloud <url> for any other node.
export const DEFAULT_CLOUD = "https://api.tickbox.cloud";

export function client(url = process.env.TICKBOX_CLOUD, { dir = home() } = {}) {
  if (!url) throw new Error("no cloud node given: pass --cloud <url> or set TICKBOX_CLOUD");
  const u = new URL(url);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
  if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) throw new Error("cloud nodes must use https (plain http is allowed for localhost only)");
  const base = u.origin;
  const key = clientKey(dir);
  async function call(method, path, body) {
    const raw = body === undefined ? "" : JSON.stringify(body);
    const res = await fetch(base + path, {
      method, body: raw || undefined,
      headers: { ...(raw ? { "content-type": "application/json" } : {}), ...signRequest(key, method, path, raw) },
    }).catch((e) => { throw new Error(`cannot reach ${base}: ${e.cause?.code || e.message}`); });
    return res;
  }
  async function jsonCall(method, path, body) {
    const res = await call(method, path, body);
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(out.error || `HTTP ${res.status}`), { status: res.status });
    return out;
  }
  return {
    url: base, account: key.id,
    node: async () => (await fetch(base + "/v1/node").catch((e) => { throw new Error(`cannot reach ${base}: ${e.cause?.code || e.message}`); })).json(),
    balance: () => jsonCall("GET", "/v1/account"),

    // Sub-keys for agents: a new ed25519 key saved in <dir>/keys/<id>.key, allowed to spend up to `budget` from this account.
    async createKey({ budget, expires = null, workers = null, label = null }) {
      const tmp = join(dir, "keys", `new-${randomBytes(6).toString("hex")}.key`);
      const k = newKeyFile(tmp);
      const g = grantOf({ parent: key.id, key: k.id, budget: String(budget), expires, workers, label });
      try {
        const out = await jsonCall("POST", "/v1/keys", { pub: k.pub, budget: String(budget), expires, workers, label, sig: signGrant(normalized(g), k) });
        const file = join(dir, "keys", k.id + ".key");
        renameSync(tmp, file);
        return { ...out, file };
      } catch (e) { rmSync(tmp, { force: true }); throw e; }
    },
    keys: () => jsonCall("GET", "/v1/keys"),
    revokeKey: (id) => jsonCall("POST", `/v1/keys/${id}/revoke`),
    proof: async (session) => (await fetch(`${base}/v1/receipts/${session}/proof`)).json(),
    anchors: async () => (await fetch(`${base}/v1/anchors`)).json(),
    async open({ worker = "shell", budget, seconds, onTick } = {}) {
      const s = await jsonCall("POST", "/v1/sessions", { worker, ...(budget != null ? { budget: String(budget) } : {}), ...(seconds != null ? { seconds } : {}) });
      const opened = Date.parse(s.opened);
      const tick = onTick && setInterval(() => {
        const sec = Math.min(Math.max(1, Math.ceil((Date.now() - opened) / 1000)), s.maxSeconds);
        onTick({ seconds: sec, max: s.maxSeconds, cost: (sec * Number(s.rate)).toFixed(4) });
      }, 250);
      let receipt = null;
      return {
        ...s, id: s.session,
        // Resolves with { code, signal, stdout, stderr, files }. onData(stream, Buffer) sees output as it arrives.
        // files: [{ path, data: Buffer|string }] written into /work first; outputs: paths in /work read back after.
        async exec(cmd, { onData, files, outputs } = {}) {
          const command = Array.isArray(cmd) ? cmd.map(shq).join(" ") : cmd;
          const body = { cmd: command };
          if (files?.length) body.files = files.map((f) => ({ path: f.path, data: Buffer.from(f.data).toString("base64") }));
          if (outputs?.length) body.outputs = outputs;
          const res = await call("POST", `/v1/sessions/${s.session}/exec`, body);
          if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || `HTTP ${res.status}`); }
          const out = { stdout: [], stderr: [] }, got = []; let exit = { code: null, signal: null }, buf = "";
          const dec = new TextDecoder();
          for await (const chunk of res.body) {
            buf += dec.decode(chunk, { stream: true });
            let i;
            while ((i = buf.indexOf("\n")) >= 0) {
              const line = buf.slice(0, i); buf = buf.slice(i + 1);
              if (!line) continue;
              const m = JSON.parse(line);
              if (m.t === "exit") exit = m;
              else if (m.t === "file") got.push(m.error ? { path: m.path, error: m.error } : { path: m.path, data: Buffer.from(m.d, "base64"), truncated: !!m.truncated });
              else { const b = Buffer.from(m.d, "base64"); out[m.t]?.push(b); onData?.(m.t, b); }
            }
          }
          return { code: exit.code, signal: exit.signal, closed: !!exit.closed, ...(exit.error ? { error: exit.error } : {}), files: got,
            stdout: Buffer.concat(out.stdout).toString(), stderr: Buffer.concat(out.stderr).toString() };
        },
        async stop() {
          if (receipt) return receipt;
          clearInterval(tick);
          const { receipt: r } = await jsonCall("POST", `/v1/sessions/${s.session}/stop`);
          if (!verifyReceipt(r).ok) throw new Error("the node returned a receipt that does not verify");
          if (r.node.id !== s.node) throw new Error("the receipt was signed by a different node than the one that opened the session");
          const rdir = join(dir, "receipts"); mkdirSync(rdir, { recursive: true });
          const file = join(rdir, r.session + ".json");
          writeFileSync(file, JSON.stringify(r, null, 2) + "\n");
          receipt = { ...r, file };
          return receipt;
        },
      };
    },
  };
}

// The node re-states the grant with the budget as 6 decimals and the expiry as a full ISO date; sign that exact form.
const normalized = (g) => {
  const [i, f = ""] = g.budget.split(".");
  return { ...g, budget: `${BigInt(i)}.${f.padEnd(6, "0").slice(0, 6)}`, expires: g.expires ? new Date(g.expires).toISOString() : null };
};

const shq = (a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : "'" + String(a).replace(/'/g, "'\\''") + "'");
