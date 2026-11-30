import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { openLedger } from "../server/ledger.js";
import { processRunner } from "../server/runner.js";
import { createApp } from "../server/app.js";
import { nodeKey } from "../src/receipt.js";
import { cloud, toMicro } from "../src/index.js";
import { createTools, startMcp } from "../src/mcp.js";

const fresh = () => mkdtempSync(join(tmpdir(), "tickbox-"));
let app, url, ledger;

before(async () => {
  ledger = openLedger(":memory:");
  app = createApp({ ledger, runner: processRunner(), key: nodeKey(fresh()), idleSeconds: 30, maxBudget: "2", rateLimit: 0 });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  url = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => { await app.shutdown(); app.server.close(); });

const fundedDir = async (amount = "1") => {
  const dir = fresh();
  const c = cloud(url, { dir });
  await c.balance();
  ledger.credit(c.account, toMicro(amount), "test");
  return { dir, c };
};

test("files go into /work and outputs come back, outside the output hash", async () => {
  const { c } = await fundedDir();
  const s = await c.open({ worker: "shell", budget: "0.1" });
  const x = await s.exec("cat in/a.txt > out.txt && echo done", { files: [{ path: "in/a.txt", data: "hello file" }], outputs: ["out.txt", "missing.txt"] });
  assert.equal(x.code, 0);
  assert.equal(x.stdout.trim(), "done");
  assert.equal(x.files[0].path, "out.txt");
  assert.equal(x.files[0].data.toString(), "hello file");
  assert.ok(x.files[1].error);
  const r = await s.stop();
  assert.equal(r.status, "completed");
});

test("file paths that leave /work are refused before anything runs", async () => {
  const { c } = await fundedDir();
  const s = await c.open({ worker: "shell", budget: "0.1" });
  for (const path of ["../x", "/etc/passwd", "a/../../b", "a//b", "a'b"])
    await assert.rejects(s.exec("true", { files: [{ path, data: "x" }] }), /bad file path/);
  await assert.rejects(s.exec("true", { outputs: ["../../node.key"] }), /bad file path/);
  await s.stop();
});

test("mcp tools: run, session, quote, verify, receipts, spend cap", async () => {
  const { dir } = await fundedDir();
  const t = createTools({ url, maxBudget: "0.10", dir });
  assert.equal(t.list.length, 8);

  const run = await t.call("tickbox_run", { language: "sh", code: "printf '%s' \"$(cat data.txt)\" > result.txt; echo ok", files: [{ path: "data.txt", content: "42" }], outputs: ["result.txt"] });
  assert.equal(run.exit_code, 0);
  assert.equal(run.stdout.trim(), "ok");
  assert.equal(run.files[0].content, "42");
  assert.equal(readFileSync(run.files[0].saved, "utf8"), "42");
  assert.equal(run.receipt.verified, true);

  await assert.rejects(t.call("tickbox_run", { command: "true", budget: "0.5" }), /above this server's cap/);

  const o = await t.call("tickbox_session_open", { worker: "shell", budget: "0.05" });
  const e1 = await t.call("tickbox_exec", { session: o.session, command: "echo kept > note.txt" });
  assert.equal(e1.exit_code, 0);
  const e2 = await t.call("tickbox_exec", { session: o.session, command: "cat note.txt" });
  assert.equal(e2.stdout.trim(), "kept");
  const closed = await t.call("tickbox_session_close", { session: o.session });
  assert.equal(closed.receipt.verified, true);

  const q = await t.call("tickbox_quote", { seconds: 250 });
  assert.equal(q.price, "0.100000 USDG");

  const v = await t.call("tickbox_verify", { receipt: closed.receipt.session });
  assert.equal(v.valid, true);
  const local = JSON.parse(readFileSync(closed.receipt.receipt_file, "utf8"));
  const bad = await t.call("tickbox_verify", { receipt: JSON.stringify({ ...local, paid: "0.000000 USDG" }) });
  assert.equal(bad.valid, false);

  const list = await t.call("tickbox_receipts", {});
  assert.equal(list.length, 2);
  const acct = await t.call("tickbox_account", {});
  assert.match(acct.account, /^0x[0-9a-f]{40}$/);
  assert.equal(acct.cap_per_run, "0.100000");
});

test("mcp speaks JSON-RPC over stdio", async () => {
  const { dir } = await fundedDir();
  const input = new PassThrough(), output = new PassThrough();
  const lines = [];
  let buf = "";
  output.on("data", (b) => { buf += b; let i; while ((i = buf.indexOf("\n")) >= 0) { lines.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } });
  process.env.TICKBOX_HOME = dir;
  const done = startMcp({ url, maxBudget: "0.10", version: "test", input, output });
  const send = (o) => input.write(JSON.stringify(o) + "\n");
  send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "1" } } });
  send({ jsonrpc: "2.0", method: "notifications/initialized" });
  send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "tickbox_quote", arguments: { seconds: 50 } } });
  send({ jsonrpc: "2.0", id: 4, method: "nope" });
  input.end();
  await done;
  delete process.env.TICKBOX_HOME;
  const by = Object.fromEntries(lines.map((l) => [l.id, l]));
  assert.equal(by[1].result.serverInfo.name, "tickbox");
  assert.equal(by[2].result.tools.length, 8);
  assert.match(by[3].result.content[0].text, /0\.020000 USDG/);
  assert.equal(by[4].error.code, -32601);
  assert.equal(lines.length, 4);
});
