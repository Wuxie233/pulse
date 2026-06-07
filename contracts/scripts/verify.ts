import { run } from "hardhat";

async function verifyContract(label: string, address: string) {
  await run("verify:verify", {
    address,
    constructorArguments: [],
  });
  console.log(`Verification submitted for ${label} at ${address}`);
}

async function main() {
  const healthReport = process.env.HEALTH_REPORT_ADDRESS;
  const agentIdentity = process.env.AGENT_IDENTITY_ADDRESS;

  if (!healthReport && !agentIdentity) {
    throw new Error(
      "Set HEALTH_REPORT_ADDRESS and/or AGENT_IDENTITY_ADDRESS to the deployed contract address(es).",
    );
  }

  if (healthReport) {
    await verifyContract("HealthReport", healthReport);
  }
  if (agentIdentity) {
    await verifyContract("AgentIdentity", agentIdentity);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
