#!/usr/bin/env node
// Tickbox Cloud node.
//   node server/main.js                          serve the API
//   node server/main.js credit <account> <USDG>  add funds to an account (operator only, runs against the local ledger)
//   node server/main.js account <account>        show an account
// Config (env): TICKBOX_HOST 127.0.0.1, TICKBOX_PORT 8787, TICKBOX_DATA ./data, TICKBOX_RATE 0.0004,
//   TICKBOX_RUNNER docker|bwrap|process (bwrap: TICKBOX_BOXES dir, TICKBOX_SECCOMP bpf file, TICKBOX_PYTHON / TICKBOX_NODE_BIN dirs), TICKBOX_NETWORK none, TICKBOX_MEMORY 512m, TICKBOX_CPUS 1,
//   TICKBOX_PIDS 256, TICKBOX_DOCKER_RUNTIME (e.g. runsc for gVisor), TICKBOX_MAX_SESSIONS 20, TICKBOX_MAX_PER_ACCOUNT 3, TICKBOX_IDLE 300, TICKBOX_MAX_BUDGET 10, TICKBOX_CURRENCY USDG,
//   TICKBOX_TRIAL 0.02 (free credit for a new account, once; TICKBOX_TRIAL_PER_CLIENT 2 per address per day, TICKBOX_TRIAL_DAY 1 USDG per day in all),
//   TICKBOX_RATE_LIMIT 240 (requests per minute per client address, 0 = off)
// On-chain deposits (all four to enable): TICKBOX_CHAIN_RPC, TICKBOX_CHAIN_ID, TICKBOX_VAULT, TICKBOX_VAULT_FROM (deploy block),
//   plus TICKBOX_TOKEN (shown to depositors) and TICKBOX_CONFIRMATIONS (default 3)
import { join, resolve } from "node:path";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { nodeKey } from "../src/receipt.js";
import { toMicro, fromMicro } from "../src/index.js";
import { openLedger } from "./ledger.js";
import { dockerRunner, bwrapRunner, processRunner } from "./runner.js";
import { createApp } from "./app.js";
import { watchDeposits } from "./deposits.js";

const env = process.env;
const data = resolve(env.TICKBOX_DATA || "data");
const ledger = openLedger(join(data, "ledger.db"));
const [cmd, ...args] = process.argv.slice(2);
// Private mode (TICKBOX_PRIVATE=1): only accounts listed in data/allow.txt may open sessions; edit it with allow/deny.
const ALLOW = join(data, "allow.txt");
const readAllow = () => new Set((existsSync(ALLOW) ? readFileSync(ALLOW, "utf8") : "").split(/\s+/).filter((x) => /^0x[0-9a-f]{40}$/.test(x)));
if (cmd === "allow" || cmd === "deny") {
  const acct = (args[0] ?? "").toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(acct)) { console.error(`usage: ${cmd} <account 0x…40 hex>`); process.exit(2); }
  const set = readAllow(); cmd === "allow" ? set.add(acct) : set.delete(acct);
  writeFileSync(ALLOW, [...set].join("\n") + "\n", { mode: 0o600 });
  console.log(`${cmd === "allow" ? "allowed" : "removed"} ${acct} · ${set.size} account(s) on the list`);
  process.exit(0);
}

if (cmd === "credit") {
  const [account, amount, ...note] = args;
  if (!/^0x[0-9a-f]{40}$/.test(account ?? "") || !amount) { console.error("usage: credit <account 0x…40 hex> <USDG> [note]"); process.exit(2); }
  const a = ledger.credit(account, toMicro(amount), note.join(" "));
  const cur = env.TICKBOX_CURRENCY || "USDG";
  console.log(`credited ${amount} ${cur} · ${a.id} balance ${fromMicro(a.balance, 6)} ${cur}`);
  process.exit(0);
}
if (cmd === "account") {
  const a = ledger.account(args[0] ?? "");
  if (!a) { console.error("no such account"); process.exit(1); }
  const cur = env.TICKBOX_CURRENCY || "USDG";
  console.log(`${a.id}\nbalance ${fromMicro(a.balance, 6)} ${cur}\nheld    ${fromMicro(a.held, 6)} ${cur}`);
  process.exit(0);
}
if (cmd === "seal") {
  const { merkleRoot } = await import("../src/merkle.js");
  const a = ledger.makeBatch(merkleRoot);
  console.log(a ? `sealed batch ${a.n} · ${a.count} receipts · root ${a.root} (publish it with contracts/scripts/anchor.js)` : "nothing to seal: no receipts since the last batch");
  process.exit(0);
}
if (cmd) { console.error(`unknown command "${cmd}"`); process.exit(2); }

const host = env.TICKBOX_HOST || "127.0.0.1", port = Number(env.TICKBOX_PORT || 8787);
const kind = env.TICKBOX_RUNNER || "docker";
if (kind === "process" && !["127.0.0.1", "::1", "localhost"].includes(host)) {
  console.error("refusing to start: the process runner has no isolation and may only listen on localhost");
  process.exit(1);
}
const bwrapWorkers = () => {
  const py = env.TICKBOX_PYTHON, nd = env.TICKBOX_NODE_BIN;   // dirs holding a python3 / node binary, mounted read-only
  return {
    python: { label: env.TICKBOX_PYTHON_LABEL || "python3", path: py ? [py] : [] },
    node: { label: env.TICKBOX_NODE_LABEL || "node", path: nd ? [nd] : [] },
    shell: { label: "sh", path: [] },
  };
};
const runner = kind === "process" ? processRunner()
  : kind === "bwrap" ? bwrapRunner({ root: env.TICKBOX_BOXES || join(data, "boxes"), workers: bwrapWorkers(), seccomp: env.TICKBOX_SECCOMP || "",
    nproc: Number(env.TICKBOX_PIDS || 64), extraRo: (env.TICKBOX_RO || "").split(",").filter(Boolean) })
  : dockerRunner({ network: env.TICKBOX_NETWORK || "none", memory: env.TICKBOX_MEMORY || "512m", cpus: env.TICKBOX_CPUS || "1",
    pids: Number(env.TICKBOX_PIDS || 256), runtime: env.TICKBOX_DOCKER_RUNTIME || "" });
const key = nodeKey(data);
const currency = env.TICKBOX_CURRENCY || "USDG";
const deposit = env.TICKBOX_VAULT && env.TICKBOX_CHAIN_RPC ? {
  chainId: Number(env.TICKBOX_CHAIN_ID || 4663), vault: env.TICKBOX_VAULT, token: env.TICKBOX_TOKEN || null, currency,
  decimals: 6, confirmations: Number(env.TICKBOX_CONFIRMATIONS || 3), method: "deposit(bytes20 account, uint256 amount)",
  fundUrl: env.TICKBOX_FUND_URL || null } : null;
// receipts closed since the last batch are sealed into a new anchor batch this often (0 turns sealing off)
const anchorEvery = Number(env.TICKBOX_ANCHOR_EVERY ?? 3600);
const app = createApp({
  ledger, runner, key,
  trial: Number(env.TICKBOX_TRIAL || 0) > 0 ? { amount: toMicro(env.TICKBOX_TRIAL), perClient: Number(env.TICKBOX_TRIAL_PER_CLIENT || 2), dayCap: toMicro(env.TICKBOX_TRIAL_DAY || "1") } : null,
  rate: env.TICKBOX_RATE || "0.0004",
  maxSessions: Number(env.TICKBOX_MAX_SESSIONS || 20), maxPerAccount: Number(env.TICKBOX_MAX_PER_ACCOUNT || 3), rateLimit: Number(env.TICKBOX_RATE_LIMIT ?? 240),
  idleSeconds: Number(env.TICKBOX_IDLE || 300), maxBudget: env.TICKBOX_MAX_BUDGET || "10", currency, deposit,
  allowed: env.TICKBOX_PRIVATE === "1" ? (a) => readAllow().has(a) : null,
  cors: env.TICKBOX_CORS ?? "*",
  anchor: { chainId: Number(env.TICKBOX_CHAIN_ID || 4663), contract: env.TICKBOX_ANCHOR || null, everySeconds: anchorEvery,
    rpc: env.TICKBOX_PUBLIC_RPC || "https://rpc.mainnet.chain.robinhood.com", explorer: env.TICKBOX_EXPLORER || "https://robin.etherscan.io" },
  log: (s) => console.log(new Date().toISOString(), s),
});
const rec = await app.recover();
if (rec.swept || rec.refunded) console.log(`recovered: removed ${rec.swept} stray sandboxes, refunded ${rec.refunded} interrupted sessions`);
if (anchorEvery > 0) {
  const t = setInterval(() => { try { const a = app.seal(); if (a) console.log(new Date().toISOString(), `sealed batch ${a.n} · ${a.receipts} receipts · ${a.root}`); } catch (e) { console.log("seal: " + e.message); } }, anchorEvery * 1000);
  t.unref();
}
let watcher = null;
if (deposit) {
  watcher = watchDeposits({ ledger, rpc: env.TICKBOX_CHAIN_RPC, vault: deposit.vault, from: Number(env.TICKBOX_VAULT_FROM || 0),
    confirmations: deposit.confirmations, log: (s) => console.log(new Date().toISOString(), s) }).start();
  console.log(`watching deposits on chain ${deposit.chainId} vault ${deposit.vault}`);
}
app.server.listen(port, host, () => console.log(`tickbox node ${key.id} · ${kind} runner · ${env.TICKBOX_PRIVATE === "1" ? "private" : "public"} · http://${host}:${port}`));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, async () => {
  console.log("shutting down, closing open sessions");
  app.server.close();
  watcher?.stop();
  await app.shutdown();
  ledger.close();
  process.exit(0);
});
