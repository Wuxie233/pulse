import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("HealthReport", function () {
  async function deployHealthReportFixture() {
    const [owner, agent, nonAgent, wallet, otherWallet] = await ethers.getSigners();
    const HealthReport = await ethers.getContractFactory("HealthReport");
    const healthReport = await HealthReport.deploy();
    await healthReport.waitForDeployment();

    return { healthReport, owner, agent, nonAgent, wallet, otherWallet };
  }

  const reportHash = ethers.keccak256(ethers.toUtf8Bytes("report:v1"));
  const portfolioHash = ethers.keccak256(ethers.toUtf8Bytes("portfolio:v1"));
  const nextReportHash = ethers.keccak256(ethers.toUtf8Bytes("report:v2"));
  const nextPortfolioHash = ethers.keccak256(ethers.toUtf8Bytes("portfolio:v2"));

  it("sets the deployer as owner and initial agent", async function () {
    const { healthReport, owner, agent } = await deployHealthReportFixture();

    expect(await healthReport.owner()).to.equal(owner.address);
    expect(await healthReport.isAgent(owner.address)).to.equal(true);
    expect(await healthReport.isAgent(agent.address)).to.equal(false);
  });

  it("lets the owner whitelist and revoke an agent", async function () {
    const { healthReport, owner, agent } = await deployHealthReportFixture();

    await expect(healthReport.connect(owner).setAgent(agent.address, true)).to.not.be.reverted;
    expect(await healthReport.isAgent(agent.address)).to.equal(true);

    await expect(healthReport.connect(owner).setAgent(agent.address, false)).to.not.be.reverted;
    expect(await healthReport.isAgent(agent.address)).to.equal(false);
  });

  it("restricts setAgent to the owner", async function () {
    const { healthReport, agent, nonAgent } = await deployHealthReportFixture();

    await expect(healthReport.connect(nonAgent).setAgent(agent.address, true)).to.be.revertedWith("not owner");
    expect(await healthReport.isAgent(agent.address)).to.equal(false);
  });

  it("allows whitelisted agents to publish and emits the report event", async function () {
    const { healthReport, owner, agent, wallet } = await deployHealthReportFixture();

    await healthReport.connect(owner).setAgent(agent.address, true);
    const tx = await healthReport.connect(agent).publishReport(wallet.address, 875, reportHash, portfolioHash);
    const receipt = await tx.wait();
    const block = await ethers.provider.getBlock(receipt!.blockNumber);
    const timestamp = block!.timestamp;

    await expect(tx)
      .to.emit(healthReport, "ReportPublished")
      .withArgs(wallet.address, 875, reportHash, portfolioHash, timestamp, agent.address);

    expect(await healthReport.getReportCount(wallet.address)).to.equal(1n);
    const latest = await healthReport.getLatestReport(wallet.address);
    expect(latest.wallet).to.equal(wallet.address);
    expect(latest.score).to.equal(875);
    expect(latest.reportHash).to.equal(reportHash);
    expect(latest.portfolioHash).to.equal(portfolioHash);
    expect(latest.timestamp).to.equal(timestamp);
    expect(latest.agent).to.equal(agent.address);
  });

  it("allows the initial owner agent to publish", async function () {
    const { healthReport, owner, wallet } = await deployHealthReportFixture();

    await healthReport.connect(owner).publishReport(wallet.address, 910, reportHash, portfolioHash);

    expect(await healthReport.getReportCount(wallet.address)).to.equal(1n);
    const latest = await healthReport.getLatestReport(wallet.address);
    expect(latest.agent).to.equal(owner.address);
    expect(latest.score).to.equal(910);
  });

  it("rejects reports from non-agents", async function () {
    const { healthReport, nonAgent, wallet } = await deployHealthReportFixture();

    await expect(
      healthReport.connect(nonAgent).publishReport(wallet.address, 700, reportHash, portfolioHash)
    ).to.be.revertedWith("not agent");

    expect(await healthReport.getReportCount(wallet.address)).to.equal(0n);
  });

  it("reverts getLatestReport when a wallet has no reports", async function () {
    const { healthReport, wallet } = await deployHealthReportFixture();

    await expect(healthReport.getLatestReport(wallet.address)).to.be.revertedWith("no reports");
  });

  it("accumulates multiple reports per wallet and returns the latest", async function () {
    const { healthReport, owner, agent, wallet } = await deployHealthReportFixture();

    await healthReport.connect(owner).setAgent(agent.address, true);
    await healthReport.connect(agent).publishReport(wallet.address, 640, reportHash, portfolioHash);

    const nextTimestamp = (await time.latest()) + 60;
    await time.setNextBlockTimestamp(nextTimestamp);
    await healthReport.connect(agent).publishReport(wallet.address, 920, nextReportHash, nextPortfolioHash);

    expect(await healthReport.getReportCount(wallet.address)).to.equal(2n);

    const firstReport = await healthReport.reports(wallet.address, 0);
    expect(firstReport.score).to.equal(640);
    expect(firstReport.reportHash).to.equal(reportHash);

    const latest = await healthReport.getLatestReport(wallet.address);
    expect(latest.wallet).to.equal(wallet.address);
    expect(latest.score).to.equal(920);
    expect(latest.reportHash).to.equal(nextReportHash);
    expect(latest.portfolioHash).to.equal(nextPortfolioHash);
    expect(latest.timestamp).to.equal(nextTimestamp);
    expect(latest.agent).to.equal(agent.address);
  });

  it("keeps report counts isolated per wallet", async function () {
    const { healthReport, owner, agent, wallet, otherWallet } = await deployHealthReportFixture();

    await healthReport.connect(owner).setAgent(agent.address, true);
    await healthReport.connect(agent).publishReport(wallet.address, 800, reportHash, portfolioHash);
    await healthReport.connect(agent).publishReport(otherWallet.address, 500, nextReportHash, nextPortfolioHash);

    expect(await healthReport.getReportCount(wallet.address)).to.equal(1n);
    expect(await healthReport.getReportCount(otherWallet.address)).to.equal(1n);

    const walletLatest = await healthReport.getLatestReport(wallet.address);
    const otherLatest = await healthReport.getLatestReport(otherWallet.address);
    expect(walletLatest.reportHash).to.equal(reportHash);
    expect(otherLatest.reportHash).to.equal(nextReportHash);
  });
});
