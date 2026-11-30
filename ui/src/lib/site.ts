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
  rate: "0.0004",
};

export const SPEC_FALLBACK = {
  rate: "0.0004", maxBudget: "2", memory: "150 MB", cpu: "0.5 core", pids: 64, fileSize: "64 MB", network: "None",
  idle: 120, chainId: 4663, confirmations: 3,
};

export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
