import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { openLedger } from "../server/ledger.js";
import { processRunner } from "../server/runner.js";
import { createApp } from "../server/app.js";
import { nodeKey, verifyReceipt } from "../src/receipt.js";
import { cloud, toMicro } from "../src/index.js";
import { merkleRoot, merkleProof, verifyProof } from "../src/merkle.js";
import { checkAnchor } from "../src/anchor.js";

const fresh = () => mkdtempSync(join(tmpdir(), "tickbox-"));
let app, url, ledger;
async function start(extra = {}, file = ":memory:") {
  const l = openLedger(file);
  const a = createApp({ ledger: l, runner: processRunner(), key: nodeKey(fresh()), idleSeconds: 30, maxBudget: "2", maxPerAccount: 1, rateLimit: 0, ...extra });
  await new Promise((r) => a.server.listen(0, "127.0.0.1", r));
  return { app: a, ledger: l, url: `http://127.0.0.1:${a.server.address().port}` };
}
before(async () => ({ app, url, ledger } = await start()));
after(async () => { await app.shutdown(); app.server.close(); });

const funded = async (amount = "1", u = url, l = ledger) => {
  const dir = fresh();
  const c = cloud(u, { dir });
  await c.balance();
  l.credit(c.account, toMicro(amount), "test");
  return { c, dir };
};
const as = (file, u = url) => { process.env.TICKBOX_KEY = file; try { return cloud(u, { dir: fresh() }); } finally { delete process.env.TICKBOX_KEY; } };
const bal = (id) => ledger.account(id).balance;

test("merkle proofs check out for every leaf and fail for an edited receipt", () => {
  for (const n of [1, 2, 3, 5, 8, 13]) {
    const rs = Array.from({ length: n }, (_, i) => ({ session: "0x" + String(i).padStart(64, "0"), paid: `0.00${i}` }));
    const root = merkleRoot(rs);
    rs.forEach((r, i) => assert.ok(verifyProof(r, merkleProof(rs, i), root), `n=${n} i=${i}`));
    assert.equal(verifyProof({ ...rs[0], paid: "9" }, merkleProof(rs, 0), root), false);
  }
});

test("a sub-key spends from its parent within its own limit, workers and slot", async () => {
  const { c: parent } = await funded("1");
  const k = await parent.createKey({ budget: "0.01", workers: ["shell"], label: "agent-1", expires: new Date(Date.now() + 3600e3).toISOString() });
  assert.ok(existsSync(k.file));
  assert.equal(k.left, "0.010000");
  const agent = as(k.file);
  assert.equal(agent.account, k.key);

  const view = await agent.balance();
  assert.equal(view.account, parent.account);
  assert.equal(view.subkey.left, "0.010000");
  assert.equal(view.balance, "0.010000");

  await assert.rejects(agent.open({ worker: "python", budget: "0.004" }), /may only use: shell/);
  await assert.rejects(agent.open({ worker: "shell", budget: "0.02" }), /above what is left on this key/);

  const s = await agent.open({ worker: "shell", budget: "0.008" });
  // the parent keeps its own slot while its agent has one open
  const own = await parent.open({ worker: "shell", budget: "0.004" });
  await assert.rejects(agent.open({ worker: "shell", budget: "0.001" }), /one per key/);
  assert.equal((await s.exec("echo from agent")).stdout.trim(), "from agent");
  const r = await s.stop();
  await own.stop();
  assert.ok(verifyReceipt(r).ok);
  assert.equal(r.account, parent.account);
  assert.equal(r.key, k.key);
});

test("sub-key accounting adds up", async () => {
  const { c: parent } = await funded("1");
  const k = await parent.createKey({ budget: "0.01" });
  const agent = as(k.file);
  const before = bal(parent.account);
  const s = await agent.open({ worker: "shell", budget: "0.004" });
  const r = await s.stop();
  const paid = toMicro(r.paid.split(" ")[0]);
  assert.equal(before - bal(parent.account), paid);
  const [row] = (await parent.keys()).keys;
  assert.equal(toMicro(row.spent), paid);
  assert.equal(row.held, "0.000000");
  assert.equal(toMicro(row.left), toMicro("0.01") - paid);
});

test("sub-keys cannot manage keys, and only the holder's signature binds a key", async () => {
  const { c: parent } = await funded("1");
  const k = await parent.createKey({ budget: "0.01" });
  const agent = as(k.file);
  await assert.rejects(agent.createKey({ budget: "0.01" }), /cannot make more keys/);
  await assert.rejects(agent.keys(), /cannot list keys/);
  // someone else's public key, without their signature over the grant
  const { c: victim } = await funded("0.5");
  const res = await fetch(url + "/v1/keys", { method: "POST" }).then((r) => r.status);
  assert.equal(res, 401);
  const forged = await (async () => {
    const { signRequest } = await import("../src/auth.js");
    const body = JSON.stringify({ pub: nodeKey(fresh()).pub, budget: "1", sig: "AAAA" });
    const pk = nodeKey(fresh());
    const r = await fetch(url + "/v1/keys", { method: "POST", body, headers: { "content-type": "application/json", ...signRequest(pk, "POST", "/v1/keys", body) } });
    return [r.status, (await r.json()).error];
  })();
  assert.equal(forged[0], 400);
  assert.match(forged[1], /signature over the grant/);
  assert.ok(victim.account);
});

test("revoking a key closes its sessions and locks it out; expired keys stop working", async () => {
  const { c: parent } = await funded("1");
  const k = await parent.createKey({ budget: "0.05" });
  const agent = as(k.file);
  const s = await agent.open({ worker: "shell", budget: "0.01" });
  const rv = await parent.revokeKey(k.key);
  assert.equal(rv.status, "revoked");
  const row = ledger.session(s.id);
  assert.equal(row.status, "key_revoked");
  await assert.rejects(agent.balance(), /revoked/);
  assert.equal((await parent.keys()).keys[0].held, "0.000000");

  const k2 = await parent.createKey({ budget: "0.05", expires: new Date(Date.now() + 1200).toISOString() });
  const a2 = as(k2.file);
  await a2.balance();
  await new Promise((r) => setTimeout(r, 1300));
  await assert.rejects(a2.open({ worker: "shell", budget: "0.004" }), /expired/);
});

test("closed receipts are sealed into batches whose proofs rebuild the root", async () => {
  const { c } = await funded("1");
  const got = [];
  for (let i = 0; i < 3; i++) { const s = await c.open({ worker: "shell", budget: "0.004" }); await s.exec(`echo ${i}`); got.push(await s.stop()); }
  const before = await c.proof(got[0].session);
  assert.equal(before.status, "unanchored");
  const a = app.seal();
  assert.ok(a.receipts >= 3);
  assert.equal(a.status, "pending");
  assert.equal(app.seal(), null);
  for (const r of got) {
    const p = await c.proof(r.session);
    assert.equal(p.anchor.root, a.root);
    const { file, ...clean } = r;
    assert.ok(verifyProof(clean, p.proof, p.anchor.root));
    assert.equal(verifyProof({ ...clean, paid: "0.000000 USDG" }, p.proof, p.anchor.root), false);
  }
  const chk = await checkAnchor(got[1], { cloud: url });
  assert.equal(chk.status, "pending");
  assert.equal((await (await fetch(url + "/v1/anchors")).json()).anchors[0].n, a.n);
});

// End to end against a local chain: TICKBOX_TEST_CHAIN=http://127.0.0.1:8545 (cd contracts && npx hardhat node)
const RPC = process.env.TICKBOX_TEST_CHAIN;
test("a sealed batch is published on chain and the receipt checks out against it", { skip: !RPC && "set TICKBOX_TEST_CHAIN to a local hardhat node" }, async () => {
  const require = createRequire(new URL("../contracts/package.json", import.meta.url));
  const { ethers } = require("ethers");
  const art = require("./artifacts/contracts/TickboxAnchor.sol/TickboxAnchor.json");
  const provider = new ethers.JsonRpcProvider(RPC, undefined, { pollingInterval: 200 });
  const owner = await provider.getSigner(0);
  const anchorer = ethers.Wallet.createRandom();
  await (await owner.sendTransaction({ to: anchorer.address, value: ethers.parseEther("1") })).wait();
  const c0 = await new ethers.ContractFactory(art.abi, art.bytecode, owner).deploy(await owner.getAddress(), anchorer.address);
  await c0.waitForDeployment();
  const contract = await c0.getAddress();

  const data = fresh();
  const n = await start({ anchor: { chainId: 31337, contract, rpc: RPC } }, join(data, "ledger.db"));
  try {
    const { c } = await funded("1", n.url, n.ledger);
    const s = await c.open({ worker: "shell", budget: "0.004" });
    const r = await s.stop();
    const sealed = n.app.seal();
    const script = fileURLToPath(new URL("../contracts/scripts/anchor.js", import.meta.url));
    const env = { ...process.env, TICKBOX_DATA: data, TICKBOX_ANCHOR: contract, TICKBOX_CHAIN_RPC: RPC, ANCHOR_KEY: anchorer.privateKey };
    const out = spawnSync(process.execPath, [script], { encoding: "utf8", env });
    assert.equal(out.status, 0, out.stderr);
    assert.match(out.stdout, new RegExp(`batch ${sealed.n} `));
    const chk = await checkAnchor(r, { cloud: n.url, rpc: RPC });
    assert.equal(chk.status, "anchored");
    assert.equal(chk.onChain, "matches");
    // running it again publishes nothing new
    const again = spawnSync(process.execPath, [script], { encoding: "utf8", env });
    assert.equal(again.stdout.trim(), "");
  } finally { await n.app.shutdown(); n.app.server.close(); n.ledger.close(); }
});
