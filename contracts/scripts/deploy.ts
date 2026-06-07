import { ethers, network } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();

  if (!deployer) {
    throw new Error("Missing deployer signer. Set PULSE_DEPLOYER_KEY before using a Mantle network.");
  }

  console.log(`Deploying HealthReport to ${network.name} with ${deployer.address}`);

  const HealthReport = await ethers.getContractFactory("HealthReport");
  const healthReport = await HealthReport.deploy();
  await healthReport.waitForDeployment();

  const address = await healthReport.getAddress();
  console.log(`HealthReport deployed to: ${address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
