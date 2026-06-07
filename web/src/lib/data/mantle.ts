import { createPublicClient, http } from "viem";
import { mantle } from "viem/chains";

export const MANTLE_CHAIN_ID = 5000;

const rpcUrl = process.env.PULSE_MANTLE_RPC_URL ?? "https://rpc.mantle.xyz";

export const mantleClient = createPublicClient({
  batch: {
    multicall: {
      batchSize: 1_024,
    },
  },
  chain: mantle,
  transport: http(rpcUrl),
});
