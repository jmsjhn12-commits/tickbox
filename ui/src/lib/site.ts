export const SITE = {
  name: "Tickbox",
  ticker: "TICK",
  tagline: "Compute that ticks by the second.",
  url: "https://tickbox.cloud",
  x: "https://x.com/tickboxcloud",
  github: "https://github.com/jmsjhn12-commits/tickbox",
  npm: "https://www.npmjs.com/package/tickbox",
  pons: process.env.NEXT_PUBLIC_PONS_URL || "",
  tokenCa: process.env.NEXT_PUBLIC_TOKEN_CA || "",
  mcpCmd: "claude mcp add tickbox -- npx -y tickbox mcp",
  tryCmd: "npx tickbox run --cloud -- echo hi",
  rate: "0.0004",
  // ---- values the owner fills in -------------------------------------------------------------------
  // private vulnerability reports go through GitHub (Security tab). Needs the repo public with
  // "Private vulnerability reporting" turned on in Settings → Code security.
  securityReport: "https://github.com/jmsjhn12-commits/tickbox/security/advisories/new",
  // Box ready time, p50. Measured 2026-12-01 on the public node: 20 runs of the exact docker+gVisor
  // create the runner uses (python:3.12-slim) until the box answered its first exec. min 469 · p50 643 · p90 976 ms.
  coldStartP50: "643",
  statsThreshold: 100,                     // below this many closed sessions, live counters stay hidden
};

/** Published limits of the public node. Rendered as static text (server HTML), never counted up. */
export const SPEC_FALLBACK = {
  rate: "0.0004", maxBudget: "2", memory: "150 MB", cpu: "0.5 core", pids: 64, fileSize: "64 MB", network: "None",
  idle: 120, chainId: 4663, confirmations: 3, mcpCap: "0.10", maxMinutes: 83,
};

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
