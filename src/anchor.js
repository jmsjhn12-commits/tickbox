// Checks a receipt's anchor end to end with no libraries: the Merkle proof from the node, then the root on chain.
import { verifyProof } from "./merkle.js";

const ROOTS = "0xc2b40ae4"; // roots(uint256), checked against the compiled contract in contracts/test/anchor.test.js

export async function rootOnChain({ rpc, contract, n }) {
  const data = ROOTS + BigInt(n).toString(16).padStart(64, "0");
  const r = await fetch(rpc, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: contract, data }, "latest"] }) });
  const j = await r.json();
  if (j.error) throw new Error("eth_call: " + j.error.message);
  return String(j.result).toLowerCase();
}

// Returns { status: "anchored" | "pending" | "unanchored" | "mismatch", ... }.
export async function checkAnchor(receipt, { cloud, rpc } = {}) {
  const base = cloud.replace(/\/$/, "");
  const p = await (await fetch(`${base}/v1/receipts/${receipt.session}/proof`, { signal: AbortSignal.timeout(15_000) })).json();
  if (p.error) throw new Error(p.error);
  if (p.status === "unanchored") return { status: "unanchored", note: p.note };
  const inBatch = verifyProof(receipt, p.proof, p.anchor.root);
  if (!inBatch) return { status: "mismatch", batch: p.anchor.n, note: "the receipt does not hash to the batch root" };
  if (p.anchor.status !== "on-chain") return { status: "pending", batch: p.anchor.n, root: p.anchor.root };
  const node = await (await fetch(`${base}/v1/node`)).json();
  const chainRpc = rpc || node.anchor?.rpc;
  if (!chainRpc || !p.contract) return { status: "anchored", batch: p.anchor.n, root: p.anchor.root, tx: p.anchor.tx, onChain: "not checked (no RPC)" };
  const onChain = await rootOnChain({ rpc: chainRpc, contract: p.contract, n: p.anchor.n });
  if (onChain !== p.anchor.root.toLowerCase()) return { status: "mismatch", batch: p.anchor.n, note: `chain has ${onChain}` };
  return { status: "anchored", batch: p.anchor.n, root: p.anchor.root, tx: p.anchor.tx, block: p.anchor.block, url: p.anchor.url, onChain: "matches" };
}
