const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TickboxAnchor", () => {
  let anchor, owner, anchorer, other;
  const r1 = "0x" + "11".repeat(32), r2 = "0x" + "22".repeat(32);
  beforeEach(async () => {
    [owner, anchorer, other] = await ethers.getSigners();
    anchor = await (await ethers.getContractFactory("TickboxAnchor")).deploy(owner.address, anchorer.address);
  });

  it("publishes batches in order and keeps them", async () => {
    await expect(anchor.connect(anchorer).anchor(1, r1, 5)).to.emit(anchor, "Anchored").withArgs(1, r1, 5);
    await anchor.connect(anchorer).anchor(2, r2, 3);
    expect(await anchor.count()).to.equal(2);
    expect(await anchor.roots(1)).to.equal(r1);
    expect(await anchor.sizes(2)).to.equal(3);
  });

  it("refuses gaps, rewrites, empty batches and strangers", async () => {
    await expect(anchor.connect(anchorer).anchor(2, r1, 1)).to.be.revertedWithCustomError(anchor, "OutOfOrder").withArgs(1);
    await anchor.connect(anchorer).anchor(1, r1, 1);
    await expect(anchor.connect(anchorer).anchor(1, r2, 1)).to.be.revertedWithCustomError(anchor, "OutOfOrder");
    await expect(anchor.connect(anchorer).anchor(2, ethers.ZeroHash, 1)).to.be.revertedWithCustomError(anchor, "Empty");
    await expect(anchor.connect(other).anchor(2, r2, 1)).to.be.revertedWithCustomError(anchor, "NotAnchorer");
  });

  it("only the owner changes the anchorer", async () => {
    await expect(anchor.connect(other).setAnchorer(other.address)).to.be.revertedWithCustomError(anchor, "NotOwner");
    await anchor.setAnchorer(other.address);
    await anchor.connect(other).anchor(1, r1, 1);
    expect(await anchor.roots(1)).to.equal(r1);
  });

  // src/anchor.js and the website read the chain without an ABI library and hardcode these
  it("selectors used by the zero-dependency clients match", async () => {
    expect(anchor.interface.getFunction("roots").selector).to.equal("0xc2b40ae4");
    expect(anchor.interface.getFunction("count").selector).to.equal("0x06661abd");
    expect(anchor.interface.getFunction("anchor").selector).to.equal("0xdfedea24");
    expect(anchor.interface.getEvent("Anchored").topicHash).to.equal("0x770041f1a960bfc5b73fb4938dd18b041e2e22692a6230c82927bf60734173ed");
  });
});
