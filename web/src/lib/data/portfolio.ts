import { erc20Abi, formatUnits, getAddress, type Address } from "viem";

import { scanApprovals } from "@/lib/data/approvals";
import { MANTLE_CHAIN_ID, mantleClient } from "@/lib/data/mantle";
import { getUsdPrices } from "@/lib/data/prices";
import { MANTLE_TOKENS, type MantleToken } from "@/lib/data/tokens";
import {
  addressSchema,
  type Asset,
  type Portfolio,
} from "@/lib/report/schema";

export async function getPortfolio(address: string): Promise<Portfolio> {
  const owner = getAddress(addressSchema.parse(address));

  const balances = await readBalances(owner);
  const heldTokens = MANTLE_TOKENS.filter(
    (_, index) => balances[index] > BigInt(0),
  );

  if (heldTokens.length === 0) {
    return {
      address: owner,
      chainId: MANTLE_CHAIN_ID,
      snapshotAt: Date.now(),
      totalUsd: 0,
      assets: [],
      approvals: [],
      protocolCount: 0,
      isEmpty: true,
    };
  }

  const prices = await getUsdPrices(heldTokens);
  const assets = heldTokens
    .map((token): Asset => {
      const balance = balances[MANTLE_TOKENS.indexOf(token)] ?? BigInt(0);
      const amount = Number(formatUnits(balance, token.decimals));
      const priceUsd = prices.get(token.address) ?? token.priceFallbackUsd;

      return {
        symbol: token.symbol,
        name: token.name,
        address: token.address,
        category: token.category,
        balance: balance.toString(),
        decimals: token.decimals,
        amount,
        priceUsd,
        usdValue: amount * priceUsd,
        protocol: token.protocol ?? null,
      };
    })
    .sort((left, right) => right.usdValue - left.usdValue);

  const approvals = await scanApprovals(owner, heldTokens);
  const protocols = new Set(
    assets.flatMap((asset) => (asset.protocol ? [asset.protocol] : [])),
  );
  const totalUsd = assets.reduce((sum, asset) => sum + asset.usdValue, 0);

  return {
    address: owner,
    chainId: MANTLE_CHAIN_ID,
    snapshotAt: Date.now(),
    totalUsd,
    assets,
    approvals,
    protocolCount: protocols.size,
    isEmpty: assets.length === 0,
  };
}

async function readBalances(owner: Address): Promise<bigint[]> {
  const results = await mantleClient.multicall({
    allowFailure: true,
    contracts: MANTLE_TOKENS.map((token) => ({
      address: token.address,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [owner],
    })),
  });

  return results.map((result) =>
    result.status === "success" && typeof result.result === "bigint"
      ? result.result
      : BigInt(0),
  );
}

export type { MantleToken };
