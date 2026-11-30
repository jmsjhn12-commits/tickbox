// The only place the UI talks to a Tickbox node. Signed calls use the browser key (see crypto.ts).
import { newKey, randomHex, sha256hex, sign, type Key } from "./crypto";
import { canonical, fromMicro, micro, type Receipt } from "./receipt";

export const API = (process.env.NEXT_PUBLIC_API || "https://api.tickbox.cloud").replace(/\/$/, "");

export type NodeInfo = {
  node: { id: string; pub: string }; rate: string; currency: string; workers: string[]; runner: string; sandbox: string;
  minBudget: string; maxBudget: string; idleSeconds: number; access: string;
  trial: { amount: string } | null;
  deposit: { chainId: number; vault: string; token: string | null; confirmations: number; decimals: number; fundUrl: string | null } | null;
  subkeys?: boolean;
  anchor?: { chainId: number; contract: string | null; rpc: string; everySeconds: number; explorer: string } | null;
};
export type KeyView = {
  key: string; label: string | null; budget: string; spent: string; held: string; left: string; workers: string[] | null;
  expires: string | null; created: string; status: "active" | "expired" | "revoked";
};
export type Anchor = { n: number; root: string; receipts: number; created: string; status: "pending" | "on-chain"; tx?: string; block?: number; chainId?: number; url?: string };
export type Proof = { status: "unanchored"; note?: string } | { status?: undefined; index: number; proof: { side: "L" | "R"; hash: string }[]; anchor: Anchor; contract?: string };
export type Stats = {
  node: string; currency: string; sessions: number; seconds: number; paid: string; accounts: number; deposits: number; deposited: string;
  recent: { session: string; worker: string; seconds: number; paid: string; closed: string; receipt: string }[];
};
export type Account = {
  account: string; currency: string; balance: string; held: string; trial: string | null;
  sessions: { id: string; worker: string; opened: number; seconds: number | null; paid: string | null; status: string }[];
};
export type Opened = { session: string; worker: string; image: string; rate: string; budget: string; maxSeconds: number; opened: string; node: string };

async function get<T>(path: string): Promise<T> {
  const r = await fetch(API + path, { cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j as T;
}

export const getNode = () => get<NodeInfo>("/v1/node");
export const getStats = () => get<Stats>("/v1/stats");
export const getReceipt = (id: string) => get<Receipt>(`/v1/receipts/${id}`);
export const getProof = (id: string) => get<Proof>(`/v1/receipts/${id}/proof`);
export const getAnchors = () => get<{ chainId: number | null; contract: string | null; anchors: Anchor[] }>("/v1/anchors");

function signed(k: Key, method: string, path: string, body?: unknown): RequestInit {
  const raw = body === undefined ? "" : JSON.stringify(body);
  const ts = String(Date.now()), nonce = randomHex(12);
  const msg = [method, path, ts, nonce, sha256hex(raw)].join("\n");
  return {
    method, body: raw || undefined, cache: "no-store",
    headers: {
      ...(raw ? { "content-type": "application/json" } : {}),
      "x-tickbox-key": k.spkiB64, "x-tickbox-ts": ts, "x-tickbox-nonce": nonce, "x-tickbox-sig": sign(msg, k),
    },
  };
}

async function call<T>(k: Key, method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(API + path, signed(k, method, path, body));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status });
  return j as T;
}

export const getAccount = (k: Key) => call<Account>(k, "GET", "/v1/account");
export const listKeys = (k: Key) => call<{ account: string; keys: KeyView[] }>(k, "GET", "/v1/keys");
export const revokeKey = (k: Key, id: string) => call<KeyView>(k, "POST", `/v1/keys/${id}/revoke`);

/** Makes an agent key in this browser, has it sign its own grant, registers it under the account key.
 *  The new private key never leaves the page; the caller hands it to the user once. */
export async function createAgentKey(account: Key, o: { budget: string; expires: string | null; workers: string[] | null; label: string | null }) {
  const sub = newKey();
  const m = micro(o.budget);
  if (m == null || m <= 0n) throw new Error("budget must be an amount above zero");
  const grant = { v: 1, type: "tickbox-subkey", parent: account.id, key: sub.id, budget: fromMicro(m, 6), expires: o.expires, workers: o.workers, label: o.label };
  const view = await call<KeyView>(account, "POST", "/v1/keys", { pub: sub.spkiB64, budget: grant.budget, expires: o.expires, workers: o.workers, label: o.label, sig: sign(canonical(grant), sub) });
  return { view, sub };
}
export const openSession = (k: Key, worker: string, budget: string) => call<Opened>(k, "POST", "/v1/sessions", { worker, budget });
export const stopSession = (k: Key, id: string) => call<{ receipt: Receipt }>(k, "POST", `/v1/sessions/${id}/stop`);

export type ExecResult = { code: number | null; signal: string | null; ms?: number; closed?: boolean };

/** Runs one command; onData gets text as the sandbox prints it. */
export async function exec(k: Key, id: string, cmd: string, onData: (stream: "stdout" | "stderr", text: string) => void): Promise<ExecResult> {
  const path = `/v1/sessions/${id}/exec`;
  const r = await fetch(API + path, signed(k, "POST", path, { cmd }));
  if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error || `HTTP ${r.status}`); }
  const reader = r.body.getReader(), dec = new TextDecoder(), bytes = new TextDecoder();
  let buf = "", exit: ExecResult = { code: null, signal: null };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      if (!line) continue;
      const m = JSON.parse(line);
      if (m.t === "exit") exit = m;
      else if (m.t === "stdout" || m.t === "stderr") onData(m.t, bytes.decode(Uint8Array.from(atob(m.d), (c) => c.charCodeAt(0)), { stream: true }));
    }
  }
  return exit;
}

export const short = (h: string, a = 6, b = 4) => (h.length > a + b + 1 ? h.slice(0, a) + "…" + h.slice(-b) : h);

export function ago(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** Pulls a session id out of whatever a user pastes: an id, a receipt URL, or JSON. */
export const sessionFrom = (s: string) => s.match(/0x[0-9a-f]{64}/i)?.[0].toLowerCase() ?? null;
