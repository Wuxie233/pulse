import "server-only";

import type { AgentIdentityConfig } from "@/lib/chain/agentIdentityTypes";

const ADDRESS = process.env.PULSE_AGENT_IDENTITY_ADDRESS?.trim() || null;
const AGENT_ID = process.env.PULSE_AGENT_ID?.trim() || null;
const CHAIN_ID = Number(process.env.PULSE_PROOF_CHAIN_ID ?? "31337");
const EXPLORER = process.env.PULSE_PROOF_EXPLORER?.trim() || null;

function explorerPathBase(path: "address" | "token") {
  if (!EXPLORER) return null;
  const withoutTrailingSlash = EXPLORER.replace(/\/+$/, "");
  if (/\/tx(?:\/\{txHash\})?$/i.test(withoutTrailingSlash)) {
    return withoutTrailingSlash.replace(/\/tx(?:\/\{txHash\})?$/i, `/${path}`);
  }
  return `${withoutTrailingSlash}/${path}`;
}

export function getAgentIdentityConfig(): AgentIdentityConfig | null {
  if (!ADDRESS || !AGENT_ID) return null;

  const addressBase = explorerPathBase("address");
  const tokenBase = explorerPathBase("token");
  if (!addressBase || !tokenBase) return null;

  return {
    address: ADDRESS,
    agentId: AGENT_ID,
    chainId: CHAIN_ID,
    explorerBase: addressBase,
    contractUrl: `${addressBase}/${ADDRESS}`,
    tokenUrl: `${tokenBase}/${ADDRESS}?a=${AGENT_ID}`,
    registryId: `eip155:${CHAIN_ID}:${ADDRESS}`,
  };
}
