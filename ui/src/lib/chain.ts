// Robinhood Chain deposits through window.ethereum (EIP-1193). No wallet library: two calls, approve then deposit.
import { keccak_256 } from "@noble/hashes/sha3";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";

export const CHAIN = {
  id: Number(process.env.NEXT_PUBLIC_CHAIN_ID || 4663),
  rpc: process.env.NEXT_PUBLIC_RPC || "https://rpc.mainnet.chain.robinhood.com",
  explorer: (process.env.NEXT_PUBLIC_EXPLORER || "https://robin.etherscan.io").replace(/\/$/, ""),
  name: "Robinhood Chain",
};
export const ENV_VAULT = process.env.NEXT_PUBLIC_VAULT || "";
export const ENV_TOKEN = process.env.NEXT_PUBLIC_TOKEN || "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168";

type Eth = { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> };
export const eth = (): Eth | null => (typeof window !== "undefined" ? ((window as unknown as { ethereum?: Eth }).ethereum ?? null) : null);

export const selector = (sig: string) => "0x" + bytesToHex(keccak_256(utf8ToBytes(sig))).slice(0, 8);
const word = (hex: string, left = false) => { const h = hex.replace(/^0x/, "").toLowerCase(); return left ? h.padEnd(64, "0") : h.padStart(64, "0"); };

/** "5.00" → 5000000n (6 decimals). Throws on anything that is not a plain positive amount. */
export function toUnits(s: string, decimals = 6): bigint {
  const t = s.trim();
  if (!/^\d+(\.\d+)?$/.test(t)) throw new Error("enter an amount like 5.00");
  const [i, f = ""] = t.split(".");
  if (f.length > decimals) throw new Error(`at most ${decimals} decimals`);
  const v = BigInt(i) * 10n ** BigInt(decimals) + BigInt(f.padEnd(decimals, "0"));
  if (v <= 0n) throw new Error("amount must be above zero");
  return v;
}

export const approveData = (spender: string, amount: bigint) => "0x095ea7b3" + word(spender) + word(amount.toString(16));
export const depositData = (account: string, amount: bigint) => selector("deposit(bytes20,uint256)") + word(account, true) + word(amount.toString(16));

/** Reads roots(n) from the TickboxAnchor contract over plain JSON-RPC (no wallet needed). */
export async function anchoredRoot(rpc: string, contract: string, n: number): Promise<string> {
  const data = "0xc2b40ae4" + word(n.toString(16));
  const r = await fetch(rpc, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: contract, data }, "latest"] }) });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return String(j.result).toLowerCase();
}

export async function connect(): Promise<string> {
  const e = eth();
  if (!e) throw new Error("no wallet found in this browser");
  const [addr] = (await e.request({ method: "eth_requestAccounts" })) as string[];
  const hex = "0x" + CHAIN.id.toString(16);
  try {
    await e.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch (err) {
    if ((err as { code?: number }).code !== 4902) throw err;
    await e.request({ method: "wallet_addEthereumChain", params: [{ chainId: hex, chainName: CHAIN.name, rpcUrls: [CHAIN.rpc],
      nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, blockExplorerUrls: [CHAIN.explorer] }] });
  }
  return addr;
}

export const send = (from: string, to: string, data: string) =>
  eth()!.request({ method: "eth_sendTransaction", params: [{ from, to, data }] }) as Promise<string>;

export async function waitReceipt(tx: string, every = 2000, tries = 120): Promise<{ status: string; blockNumber: string }> {
  for (let i = 0; i < tries; i++) {
    const r = (await eth()!.request({ method: "eth_getTransactionReceipt", params: [tx] })) as { status: string; blockNumber: string } | null;
    if (r) { if (r.status !== "0x1") throw new Error("transaction reverted"); return r; }
    await new Promise((res) => setTimeout(res, every));
  }
  throw new Error("timed out waiting for the transaction");
}
