// Receipt checks, done entirely in the browser: signature, node id, and the numbers adding up.
import { idFromSpki, pubFromSpki, unb64, verifySig, sign, bytesToHex, hexToBytes, utf8ToBytes, type Key } from "./crypto";
import { sha256 } from "@noble/hashes/sha2";

export type Receipt = {
  v: number; mode: string; session: string; worker: string; seconds: number; rate: string; budget: string;
  paid: string; refund: string; status: string; settlement: string; output: string | null;
  opened?: string; closed?: string; account?: string; image?: string | null;
  execs?: { cmd: string; code: number | null; signal: string | null }[];
  node: { id: string; pub: string }; sig: string; [k: string]: unknown;
};

export function canonical(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object")
    return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical((v as Record<string, unknown>)[k])).join(",") + "}";
  return JSON.stringify(v);
}

/** "0.164800 USDG" or "0.0004" → micro-units. */
export function micro(s: string | number | null | undefined): bigint | null {
  const m = String(s ?? "").trim().match(/^(\d+)(?:\.(\d{1,6}))?/);
  if (!m) return null;
  return BigInt(m[1]) * 1_000_000n + BigInt((m[2] ?? "").padEnd(6, "0"));
}
export function fromMicro(m: bigint, places = 4) {
  const s = (m / 1_000_000n).toString() + "." + (m % 1_000_000n).toString().padStart(6, "0");
  return s.slice(0, s.indexOf(".") + 1 + places);
}

export type Check = { name: string; ok: boolean; detail: string };
export type Verdict = { ok: boolean; checks: Check[] };

export function verifyReceipt(r: Receipt | null | undefined): Verdict {
  if (!r || typeof r !== "object" || !r.sig || !r.node?.pub)
    return { ok: false, checks: [{ name: "Receipt", ok: false, detail: "not a receipt" }] };
  const spki = unb64(r.node.pub);
  const pub = pubFromSpki(spki);
  const idOk = idFromSpki(spki) === r.node.id;
  const { sig, file: _file, ...body } = r as Receipt & { file?: unknown };
  const sigOk = !!pub && verifySig(canonical(body), sig, pub);
  const budget = micro(r.budget), paid = micro(r.paid), refund = micro(r.refund), rate = micro(r.rate);
  let mathOk = budget != null && paid != null && refund != null && paid + refund === budget;
  if (mathOk && rate != null && r.status !== "interrupted") {
    const expected = BigInt(r.seconds) * rate;
    mathOk = paid === (expected > budget! ? budget : expected);
  }
  const checks: Check[] = [
    { name: "Signature", ok: sigOk, detail: sigOk ? "ed25519 signature matches every field" : "signature does not match the receipt" },
    { name: "Node key", ok: idOk, detail: idOk ? "node id is derived from the signing key" : "node id does not match its public key" },
    { name: "Arithmetic", ok: mathOk, detail: mathOk ? "seconds × rate = paid, paid + refund = budget" : "the amounts do not add up" },
  ];
  return { ok: checks.every((c) => c.ok), checks };
}

/* ---------- anchoring: sha256 Merkle tree over whole signed receipts (src/merkle.js) ---------- */
const concat = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
export function leafHash(r: Receipt) {
  const { file: _f, ...body } = r as Receipt & { file?: unknown };
  return sha256(concat(new Uint8Array([0]), utf8ToBytes(canonical(body))));
}
/** Recomputes the batch root from the receipt and its proof path. */
export function rootFromProof(r: Receipt, proof: { side: "L" | "R"; hash: string }[]) {
  let acc = leafHash(r);
  for (const { side, hash } of proof) {
    const sib = hexToBytes(hash.replace(/^0x/, ""));
    acc = sha256(side === "L" ? concat(new Uint8Array([1]), sib, acc) : concat(new Uint8Array([1]), acc, sib));
  }
  return "0x" + bytesToHex(acc);
}

/** A visit receipt signed by a throwaway browser key: same format, settlement "visit", no money involved. */
export function signVisit(k: Key, seconds: number, openedMs: number): Receipt {
  const rate = 400n, budget = BigInt(Math.max(seconds, 1)) * rate, paid = BigInt(seconds) * rate;
  const body = {
    v: 1, mode: "visit", session: "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join(""),
    worker: "browser", opened: new Date(openedMs).toISOString(), closed: new Date().toISOString(), seconds,
    rate: "0.000400 USDG/s", budget: fromMicro(budget, 6) + " USDG", paid: fromMicro(paid, 6) + " USDG",
    refund: fromMicro(budget - paid, 6) + " USDG", status: "completed", settlement: "visit", execs: [], output: null,
    node: { id: k.id, pub: k.spkiB64 },
  };
  return { ...body, sig: sign(canonical(body), k) } as Receipt;
}
