// Publishes the node's sealed receipt batches on chain, in order. Run on the node's server (it reads the ledger),
// e.g. every hour from deploy/tickbox-anchor.timer:
//   TICKBOX_DATA=/var/lib/tickbox TICKBOX_ANCHOR=0x… ANCHOR_KEY=0x… node contracts/scripts/anchor.js
// ANCHOR_KEY is a hot wallet set as the contract's anchorer; it only needs a little ETH for gas and can't move funds.
const { join } = require("node:path");
const { JsonRpcProvider, Wallet, Contract } = require("ethers");

const ABI = [
  "function anchor(uint256 n, bytes32 root, uint256 receipts)",
  "function roots(uint256) view returns (bytes32)",
  "function count() view returns (uint256)",
  "event Anchored(uint256 indexed n, bytes32 root, uint256 receipts)",
];

async function main() {
  const env = process.env;
  const rpc = env.TICKBOX_CHAIN_RPC || env.RPC_URL || "https://rpc.mainnet.chain.robinhood.com";
  if (!env.TICKBOX_ANCHOR) throw new Error("set TICKBOX_ANCHOR to the TickboxAnchor contract address");
  const keyHex = env.ANCHOR_KEY || env.DEPLOYER_KEY;
  if (!keyHex) throw new Error("set ANCHOR_KEY to the anchorer wallet's private key");
  const { openLedger } = await import("../../server/ledger.js");
  const ledger = openLedger(join(env.TICKBOX_DATA || "data", "ledger.db"));
  const provider = new JsonRpcProvider(rpc);
  const { chainId } = await provider.getNetwork();
  const c = new Contract(env.TICKBOX_ANCHOR, ABI, new Wallet(keyHex, provider));
  const confirmations = Number(env.TICKBOX_CONFIRMATIONS || 1);

  for (const a of ledger.pendingAnchors()) {
    const onChain = await c.roots(a.n);
    if (onChain !== "0x" + "0".repeat(64)) {
      // already published (a run that crashed after sending): recover the tx from the event, or stop on a mismatch
      if (onChain.toLowerCase() !== a.root.toLowerCase()) throw new Error(`batch ${a.n} on chain has root ${onChain}, ledger has ${a.root}`);
      const [ev] = await c.queryFilter(c.filters.Anchored(a.n));
      ledger.anchored(a.n, ev.transactionHash, ev.blockNumber, Number(chainId));
      console.log(`batch ${a.n} was already on chain · tx ${ev.transactionHash}`);
      continue;
    }
    const tx = await c.anchor(a.n, a.root, a.count);
    const rc = await tx.wait(confirmations);
    ledger.anchored(a.n, tx.hash, rc.blockNumber, Number(chainId));
    console.log(`batch ${a.n} · ${a.count} receipts · root ${a.root} · tx ${tx.hash} · block ${rc.blockNumber}`);
  }
  ledger.close();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
