import { expect } from "chai";
import { ethers } from "hardhat";

describe("AgentIdentity", function () {
  async function deployAgentIdentityFixture() {
    const [owner, operator, stranger, recipient] = await ethers.getSigners();
    const AgentIdentity = await ethers.getContractFactory("AgentIdentity");
    const identity = await AgentIdentity.deploy();
    await identity.waitForDeployment();

    return { identity, owner, operator, stranger, recipient };
  }

  const agentURI = "data:application/json;base64,eyJuYW1lIjoiUHVsc2UgQXVkaXQgQWdlbnQifQ==";
  const updatedURI = "ipfs://bafyPulseAgentRegistrationV2";

  it("exposes ERC-721 name and symbol", async function () {
    const { identity } = await deployAgentIdentityFixture();

    expect(await identity.name()).to.equal("Pulse Trustless Agent");
    expect(await identity.symbol()).to.equal("PULSEAGENT");
  });

  it("registers a bare agent, minting agentId 1 to the caller", async function () {
    const { identity, owner } = await deployAgentIdentityFixture();

    const register = identity.getFunction("register()");
    await expect(register())
      .to.emit(identity, "Registered")
      .withArgs(1n, "", owner.address);

    expect(await identity.ownerOf(1n)).to.equal(owner.address);
    expect(await identity.tokenURI(1n)).to.equal("");
    expect(await identity.totalAgents()).to.equal(1n);
  });

  it("registers an agent with a URI and sets tokenURI to the agentURI", async function () {
    const { identity, owner } = await deployAgentIdentityFixture();

    const register = identity.getFunction("register(string)");
    await expect(register(agentURI))
      .to.emit(identity, "Registered")
      .withArgs(1n, agentURI, owner.address);

    expect(await identity.tokenURI(1n)).to.equal(agentURI);
  });

  it("auto-increments agentId across registrations", async function () {
    const { identity } = await deployAgentIdentityFixture();

    const registerBare = identity.getFunction("register()");
    const registerUri = identity.getFunction("register(string)");
    await registerBare();
    await registerUri(agentURI);

    expect(await identity.totalAgents()).to.equal(2n);
    expect(await identity.tokenURI(2n)).to.equal(agentURI);
  });

  it("registers with metadata and stores it on-chain", async function () {
    const { identity, owner } = await deployAgentIdentityFixture();

    const wallet = ethers.zeroPadValue(owner.address, 32);
    const register = identity.getFunction("register(string,(string,bytes)[])");
    const tx = await register(agentURI, [{ metadataKey: "agentWallet", metadataValue: wallet }]);

    await expect(tx).to.emit(identity, "MetadataSet");
    expect(await identity.getMetadata(1n, "agentWallet")).to.equal(wallet);
    expect(await identity.getMetadata(1n, "missing")).to.equal("0x");
  });

  it("lets the agent owner update the agentURI and emits URIUpdated", async function () {
    const { identity, owner } = await deployAgentIdentityFixture();

    await identity.getFunction("register(string)")(agentURI);

    await expect(identity.connect(owner).setAgentURI(1n, updatedURI))
      .to.emit(identity, "URIUpdated")
      .withArgs(1n, updatedURI, owner.address);

    expect(await identity.tokenURI(1n)).to.equal(updatedURI);
  });

  it("lets an approved operator update the agentURI", async function () {
    const { identity, owner, operator } = await deployAgentIdentityFixture();

    await identity.getFunction("register(string)")(agentURI);
    await identity.connect(owner).approve(operator.address, 1n);

    await expect(identity.connect(operator).setAgentURI(1n, updatedURI)).to.not.be.reverted;
    expect(await identity.tokenURI(1n)).to.equal(updatedURI);
  });

  it("rejects agentURI updates from non-owners", async function () {
    const { identity, stranger } = await deployAgentIdentityFixture();

    await identity.getFunction("register(string)")(agentURI);

    await expect(
      identity.connect(stranger).setAgentURI(1n, updatedURI)
    ).to.be.revertedWith("not authorized");
  });

  it("rejects setMetadata from non-owners", async function () {
    const { identity, stranger } = await deployAgentIdentityFixture();

    await identity.getFunction("register(string)")(agentURI);

    await expect(
      identity.connect(stranger).setMetadata(1n, "agentWallet", "0x1234")
    ).to.be.revertedWith("not authorized");
  });

  it("reverts metadata reads for a nonexistent agent", async function () {
    const { identity } = await deployAgentIdentityFixture();

    await expect(identity.getMetadata(99n, "agentWallet")).to.be.reverted;
  });

  it("transfers the agent identity like a standard ERC-721", async function () {
    const { identity, owner, recipient } = await deployAgentIdentityFixture();

    await identity.getFunction("register(string)")(agentURI);
    await identity
      .connect(owner)
      ["safeTransferFrom(address,address,uint256)"](owner.address, recipient.address, 1n);

    expect(await identity.ownerOf(1n)).to.equal(recipient.address);

    await expect(identity.connect(recipient).setAgentURI(1n, updatedURI)).to.not.be.reverted;
    await expect(
      identity.connect(owner).setAgentURI(1n, agentURI)
    ).to.be.revertedWith("not authorized");
  });
});
