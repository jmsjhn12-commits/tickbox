// Deploys TickboxAnchor. OWNER can replace the anchorer; ANCHORER is the hot wallet the node's anchor timer signs with.
//   cd contracts && DEPLOYER_KEY=… OWNER=0x… ANCHORER=0x… npx hardhat run scripts/deploy-anchor.js --network robinhood
const { ethers } = require("hardhat");
async function main() {
  const { OWNER: owner, ANCHORER: anchorer } = process.env;
  if (!ethers.isAddress(owner || "")) throw new Error("set OWNER to the address that may change the anchorer");
  if (!ethers.isAddress(anchorer || "")) throw new Error("set ANCHORER to the hot wallet address that publishes batches");
  const c = await (await ethers.getContractFactory("TickboxAnchor")).deploy(owner, anchorer);
  await c.waitForDeployment();
  const rc = await c.deploymentTransaction().wait();
  console.log(`TickboxAnchor ${await c.getAddress()} · owner ${owner} · anchorer ${anchorer} · block ${rc.blockNumber}`);
  console.log(`node env: TICKBOX_ANCHOR=${await c.getAddress()}   (tickbox.service and /etc/tickbox/anchor.env)`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
