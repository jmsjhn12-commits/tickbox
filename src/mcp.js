// Tickbox MCP server: stdio JSON-RPC (Model Context Protocol), no dependencies.
// Gives an agent eight tools to rent a sandbox by the second, with a spend cap per run.
import { createInterface } from "node:readline";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, sep, dirname } from "node:path";
import { client } from "./cloud.js";
import { home } from "./receipt.js";
import { quote, receipts, verifyReceipt, toMicro, fromMicro, DEFAULT_RATE } from "./index.js";
import { loadReceipt } from "./load.js";
import { checkAnchor } from "./anchor.js";

const MAX_IN = 512 * 1024, MAX_INLINE = 64 * 1024;
const LANG = {
  python: { worker: "python", file: ".tickbox/main.py", run: "python3 .tickbox/main.py" },
  node: { worker: "node", file: ".tickbox/main.js", run: "node .tickbox/main.js" },
  sh: { worker: "shell", file: ".tickbox/main.sh", run: "sh .tickbox/main.sh" },
};

const fileSchema = {
  type: "array", description: "Files written into /work before the code runs (512 KB per call in all).",
  items: { type: "object", required: ["path"], properties: {
    path: { type: "string", description: "Relative path inside /work, e.g. data/input.csv" },
    content: { type: "string", description: "File text (or base64 when encoding is base64)" },
    encoding: { type: "string", enum: ["utf8", "base64"] },
    local_path: { type: "string", description: "Instead of content: a file on this machine to send" } } },
};
const outputsSchema = { type: "array", items: { type: "string" }, description: "Paths in /work to bring back after the run. Saved to ~/.tickbox/files/<session>/; text files up to 64 KB are also returned inline." };
const runProps = {
  language: { type: "string", enum: ["python", "node", "sh"], description: "Language of `code`" },
  code: { type: "string", description: "Source to run (Python 3.12, Node 24 or POSIX sh)" },
  command: { type: "string", description: "Instead of code: a shell command to run in /work" },
  files: fileSchema, outputs: outputsSchema,
};

const TOOLS = [
  { name: "tickbox_run", description: "Run code once in a fresh sealed sandbox (no network, 150 MB, 0.5 CPU), billed per second in USDG. Returns stdout, stderr, exit code, seconds billed, paid, refund and the verified signed receipt.",
    inputSchema: { type: "object", properties: { ...runProps, worker: { type: "string", enum: ["python", "node", "shell"], description: "Worker for `command` (default shell)" }, budget: { type: "string", description: "USDG to hold for this run (at most the server's per-run cap)" } } } },
  { name: "tickbox_session_open", description: "Open a persistent sandbox. /work persists between tickbox_exec calls. Billed per second while open; closes itself after 2 idle minutes. Close it with tickbox_session_close.",
    inputSchema: { type: "object", properties: { worker: { type: "string", enum: ["python", "node", "shell"] }, budget: { type: "string", description: "USDG to hold (at most the per-run cap)" } } } },
  { name: "tickbox_exec", description: "Run code or a command in an open session. /work persists.",
    inputSchema: { type: "object", required: ["session"], properties: { session: { type: "string" }, ...runProps } } },
  { name: "tickbox_session_close", description: "Close a session: pay the seconds used, refund the rest, return the verified receipt.",
    inputSchema: { type: "object", required: ["session"], properties: { session: { type: "string" } } } },
  { name: "tickbox_account", description: "Account id, balance, free trial, rate, workers and how to fund the account.",
    inputSchema: { type: "object", properties: {} } },
  { name: "tickbox_quote", description: "Price of a number of seconds.",
    inputSchema: { type: "object", required: ["seconds"], properties: { seconds: { type: "integer", minimum: 1 } } } },
  { name: "tickbox_verify", description: "Verify a receipt from a session id, a receipt URL or receipt JSON.",
    inputSchema: { type: "object", required: ["receipt"], properties: { receipt: { type: "string" } } } },
  { name: "tickbox_receipts", description: "Latest receipts saved on this machine.",
    inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 100 } } } },
];

const amount = (s) => toMicro(String(s).split(" ")[0]);
export function checkMath(r) {
  try { return amount(r.paid) + amount(r.refund) === amount(r.budget); } catch { return false; }
}

export function mcpSetup() {
  const block = { mcpServers: { tickbox: { command: "npx", args: ["-y", "tickbox", "mcp"], env: { TICKBOX_MAX_BUDGET: "0.10" } } } };
  return `Claude Code:\n  claude mcp add tickbox -- npx -y tickbox mcp\n\nClaude Desktop, Cursor and other MCP clients (add to their MCP config):\n${JSON.stringify(block, null, 2)}`;
}

export function createTools({ url, maxBudget = "0.10", dir = home() }) {
  const capM = toMicro(maxBudget);
  if (capM <= 0n) throw new Error("--max-budget must be above zero");
  let c = null;
  const cl = () => (c ??= client(url, { dir }));
  const open = new Map();

  const budgetOf = (b) => {
    if (b == null || b === "") return capM;
    const m = toMicro(b);
    if (m <= 0n) throw new Error("budget must be above zero");
    if (m > capM) throw new Error(`budget ${b} is above this server's cap of ${fromMicro(capM, 6)} USDG per run (raise it with --max-budget or TICKBOX_MAX_BUDGET)`);
    return m;
  };

  function filesIn(files = []) {
    let total = 0;
    const out = files.map((f) => {
      if (!f?.path) throw new Error("every file needs a path");
      let data;
      if (f.local_path) data = readFileSync(f.local_path);
      else if (typeof f.content === "string") data = Buffer.from(f.content, f.encoding === "base64" ? "base64" : "utf8");
      else throw new Error(`file ${f.path}: give content or local_path`);
      total += data.length;
      return { path: f.path, data };
    });
    if (total > MAX_IN) throw new Error(`files are ${Math.ceil(total / 1024)} KB; at most 512 KB per call`);
    return out;
  }

  function plan(args, fallbackWorker) {
    const files = filesIn(args.files);
    if (args.code != null) {
      const l = LANG[args.language ?? "python"];
      if (!l) throw new Error(`language must be python, node or sh`);
      files.push({ path: l.file, data: Buffer.from(String(args.code)) });
      if (files.reduce((n, f) => n + f.data.length, 0) > MAX_IN) throw new Error("code and files are above 512 KB per call");
      return { worker: l.worker, cmd: l.run, files };
    }
    if (!args.command) throw new Error("give code (with language) or command");
    return { worker: args.worker ?? fallbackWorker ?? "shell", cmd: String(args.command), files };
  }

  function outputsBack(session, got = []) {
    const base = resolve(dir, "files", session);
    return got.map((f) => {
      if (f.error) return { path: f.path, error: f.error };
      const local = resolve(base, f.path);
      if (!local.startsWith(base + sep)) return { path: f.path, error: "path leaves the files folder" };
      mkdirSync(dirname(local), { recursive: true });
      writeFileSync(local, f.data);
      const text = f.data.length <= MAX_INLINE ? f.data.toString("utf8") : null;
      const isText = text != null && !text.includes("\u0000") && !text.includes("�");
      return { path: f.path, saved: local, bytes: f.data.length, ...(f.truncated ? { truncated: true } : {}), ...(isText ? { content: text } : {}) };
    });
  }

  const summary = (r) => ({ session: r.session, worker: r.worker, seconds: r.seconds, paid: r.paid, refund: r.refund, status: r.status,
    verified: verifyReceipt(r).ok && checkMath(r), receipt_url: `${cl().url}/v1/receipts/${r.session}`, receipt_file: r.file });
  const result = (x) => ({ exit_code: x.code, signal: x.signal ?? null, stdout: x.stdout, stderr: x.stderr, ...(x.error ? { error: x.error } : {}) });

  return {
    list: TOOLS,
    async call(name, a = {}) {
      switch (name) {
        case "tickbox_run": {
          const p = plan(a);
          const s = await cl().open({ worker: p.worker, budget: fromMicro(budgetOf(a.budget), 6) });
          let x;
          try { x = await s.exec(p.cmd, { files: p.files, outputs: a.outputs }); }
          catch (e) { await s.stop().catch(() => {}); throw e; }
          const r = await s.stop();
          return { ...result(x), files: outputsBack(s.id, x.files), receipt: summary(r) };
        }
        case "tickbox_session_open": {
          const s = await cl().open({ worker: a.worker ?? "python", budget: fromMicro(budgetOf(a.budget), 6) });
          open.set(s.id, s);
          return { session: s.id, worker: s.worker, budget: s.budget, rate: s.rate, max_seconds: s.maxSeconds, idle_close_seconds: 120 };
        }
        case "tickbox_exec": {
          const s = open.get(a.session);
          if (!s) throw new Error("no open session with that id in this MCP server (open one with tickbox_session_open)");
          const p = plan(a, s.worker);
          const x = await s.exec(p.cmd, { files: p.files, outputs: a.outputs });
          if (x.closed) { open.delete(a.session); }
          return { ...result(x), files: outputsBack(s.id, x.files), ...(x.closed ? { session_closed: true, note: "the budget ran out; close it to get the receipt" } : {}) };
        }
        case "tickbox_session_close": {
          const s = open.get(a.session);
          if (!s) throw new Error("no open session with that id in this MCP server");
          const r = await s.stop();
          open.delete(a.session);
          return { receipt: summary(r) };
        }
        case "tickbox_account": {
          const [acct, node] = await Promise.all([cl().balance(), cl().node()]);
          const d = node.deposit;
          return { account: acct.account, ...(acct.subkey ? { sub_key: acct.subkey, note: "this agent uses a sub-key: balance is what it may still spend" } : {}),
            node: cl().url, balance: acct.balance, held: acct.held, currency: acct.currency, trial_just_added: acct.trial,
            rate_per_second: node.rate, workers: node.workers, cap_per_run: fromMicro(capM, 6),
            fund: d ? { chain_id: d.chainId, vault: d.vault, token: d.token, method: d.method, confirmations: d.confirmations,
              url: d.fundUrl ? `${d.fundUrl}?account=${acct.account}` : null } : "ask the node operator to credit this account" };
        }
        case "tickbox_quote": {
          const n = Number(a.seconds);
          if (!Number.isInteger(n) || n < 1) throw new Error("seconds must be a whole number above zero");
          let rate = DEFAULT_RATE;
          try { rate = (await cl().node()).rate; } catch {}
          return { seconds: n, rate, price: quote(n, rate) + " USDG" };
        }
        case "tickbox_verify": {
          const r = await loadReceipt(a.receipt, { cloud: cl().url });
          const v = verifyReceipt(r), math = checkMath(r);
          let anchored = "local receipt: nothing to anchor";
          if (r?.mode === "cloud") { try { anchored = await checkAnchor(r, { cloud: cl().url }); } catch (e) { anchored = "not checked: " + e.message; } }
          return { valid: v.ok && math && anchored?.status !== "mismatch", signature: v.ok ? "valid" : v.reason, amounts_add_up: math, anchor: anchored,
            session: r?.session, seconds: r?.seconds, paid: r?.paid, refund: r?.refund, signed_by_node: r?.node?.id, ...(r?.key ? { sub_key: r.key } : {}) };
        }
        case "tickbox_receipts": {
          return receipts(dir).slice(0, a.limit ?? 10).map((r) => ({ session: r.session, closed: r.closed, worker: r.worker, seconds: r.seconds,
            paid: r.paid, status: r.status, settlement: r.settlement, file: r.file }));
        }
        default: throw Object.assign(new Error(`unknown tool ${name}`), { code: -32602 });
      }
    },
    async closeAll() { for (const s of open.values()) await s.stop().catch(() => {}); open.clear(); },
  };
}

export async function startMcp({ url, maxBudget, version = "0.0.0", input = process.stdin, output = process.stdout }) {
  const tools = createTools({ url, maxBudget });
  const send = (o) => output.write(JSON.stringify(o) + "\n");
  const reply = (id, result) => send({ jsonrpc: "2.0", id, result });
  const fail = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });

  async function handle(msg) {
    const { id, method, params } = msg;
    const isCall = id !== undefined && id !== null;
    try {
      if (method === "initialize")
        return reply(id, { protocolVersion: params?.protocolVersion ?? "2025-06-18", capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "tickbox", version }, instructions: "Rent a sealed sandbox by the second. Use tickbox_run for one-off code; open a session for multi-step work and always close it." });
      if (method === "ping") return isCall && reply(id, {});
      if (method === "tools/list") return reply(id, { tools: tools.list });
      if (method === "tools/call") {
        try {
          const out = await tools.call(params?.name, params?.arguments ?? {});
          return reply(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], isError: false });
        } catch (e) {
          if (e.code === -32602) return fail(id, -32602, e.message);
          return reply(id, { content: [{ type: "text", text: "Error: " + e.message }], isError: true });
        }
      }
      if (!isCall) return; // notifications (initialized, cancelled) need no answer
      return fail(id, -32601, `method not found: ${method}`);
    } catch (e) {
      if (isCall) fail(id, -32603, e.message);
    }
  }

  const rl = createInterface({ input, crlfDelay: Infinity });
  const pending = new Set();
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return fail(null, -32700, "parse error"); }
    for (const m of Array.isArray(msg) ? msg : [msg]) { const p = handle(m); pending.add(p); p.finally(() => pending.delete(p)); }
  });
  await new Promise((r) => rl.on("close", r));
  await Promise.allSettled([...pending]);
  await tools.closeAll(); // settle anything the agent left open
}
