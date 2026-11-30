// Receipt anchoring: a batch of receipts becomes one sha256 Merkle root that the node publishes on chain.
//   leaf = sha256(0x00 || canonical(receipt))       (the whole signed receipt, sig included)
//   node = sha256(0x01 || left || right)            (an odd node at the end of a level moves up as is)
// The 0x00/0x01 prefixes keep a leaf from ever being passed off as an inner node.
import { createHash } from "node:crypto";
import { canonical } from "./receipt.js";

const h = (...parts) => { const x = createHash("sha256"); for (const p of parts) x.update(p); return x.digest(); };
const L = Buffer.from([0]), N = Buffer.from([1]);

export const leafHash = (receipt) => h(L, Buffer.from(canonical(typeof receipt === "string" ? JSON.parse(receipt) : stripLocal(receipt))));
const stripLocal = ({ file, ...r }) => r;

function levels(leaves) {
  const out = [leaves];
  while (out[out.length - 1].length > 1) {
    const cur = out[out.length - 1], next = [];
    for (let i = 0; i < cur.length; i += 2) next.push(i + 1 < cur.length ? h(N, cur[i], cur[i + 1]) : cur[i]);
    out.push(next);
  }
  return out;
}

export function merkleRoot(receipts) {
  if (!receipts.length) throw new Error("no receipts to anchor");
  const lv = levels(receipts.map(leafHash));
  return "0x" + lv[lv.length - 1][0].toString("hex");
}

// Proof for the receipt at `index`: the sibling hashes from the leaf up, each marked with the side it sits on.
export function merkleProof(receipts, index) {
  const lv = levels(receipts.map(leafHash));
  const path = [];
  for (let d = 0; d < lv.length - 1; d++) {
    const cur = lv[d], sib = index ^ 1;
    if (sib < cur.length) path.push({ side: index & 1 ? "L" : "R", hash: "0x" + cur[sib].toString("hex") });
    index >>= 1;
  }
  return path;
}

export function verifyProof(receipt, proof, root) {
  let acc = leafHash(receipt);
  for (const { side, hash } of proof) {
    const sib = Buffer.from(hash.slice(2), "hex");
    acc = side === "L" ? h(N, sib, acc) : h(N, acc, sib);
  }
  return "0x" + acc.toString("hex") === String(root).toLowerCase();
}
