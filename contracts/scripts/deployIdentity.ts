import { ethers, network } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();

  if (!deployer) {
    throw new Error("Missing deployer signer. Set PULSE_DEPLOYER_KEY before using a Mantle network.");
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  console.log(`Deploying AgentIdentity to ${network.name} (chainId ${chainId}) with ${deployer.address}`);

  const AgentIdentity = await ethers.getContractFactory("AgentIdentity");
  const identity = await AgentIdentity.deploy();
  await identity.waitForDeployment();
  const registryAddress = await identity.getAddress();
  console.log(`AgentIdentity deployed to: ${registryAddress}`);

  const registerTx = await identity.getFunction("register()")();
  const registerReceipt = await registerTx.wait();
  const registeredEvent = registerReceipt?.logs
    .map((log) => {
      try {
        return identity.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .find((parsed) => parsed?.name === "Registered");
  const agentId = registeredEvent ? (registeredEvent.args.agentId as bigint) : 1n;
  console.log(`Registered Pulse Audit Agent with agentId ${agentId}`);

  const registration = {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "Pulse Audit Agent",
    description:
      "Defensive AI agent that scores Mantle wallet health and anchors verifiable report hashes on-chain.",
    image: "https://pulse.wuxie233.com/brand/agent.png",
    services: [{ name: "web", endpoint: "https://pulse.wuxie233.com/" }],
    active: true,
    registrations: [
      {
        agentId: Number(agentId),
        agentRegistry: `eip155:${chainId}:${registryAddress}`,
      },
    ],
    supportedTrust: ["reputation"],
  };
  const agentURI = `data:application/json;base64,${Buffer.from(
    JSON.stringify(registration),
  ).toString("base64")}`;

  const uriTx = await identity.setAgentURI(agentId, agentURI);
  await uriTx.wait();
  console.log(`Set agentURI for agentId ${agentId}`);
  console.log(`agentRegistry: eip155:${chainId}:${registryAddress}`);
  console.log(`agentURI: ${agentURI}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
