import type { Address } from "viem";

import type { AssetCategory } from "@/lib/report/schema";

export type MantleToken = {
  symbol: string;
  name: string;
  address: Address;
  decimals: number;
  category: AssetCategory;
  protocol?: string;
  priceFallbackUsd: number;
  /** CoinGecko id, priced via DeFiLlama's coingecko proxy. null = use fallback. */
  coingeckoId: string | null;
};

export const MANTLE_TOKENS: readonly MantleToken[] = [
  {
    symbol: "WMNT",
    name: "Wrapped Mantle",
    address: "0x78c1b0C915c4FAA5FffA6CAbf0219DA63d7f4cb8",
    decimals: 18,
    category: "governance",
    protocol: "Mantle",
    priceFallbackUsd: 1.1,
    coingeckoId: "mantle",
  },
  {
    symbol: "mETH",
    name: "mETH",
    address: "0xcDA86A272531e8640cD7F1a92c01839911B90bb0",
    decimals: 18,
    category: "ethDerivative",
    protocol: "Mantle LSP",
    priceFallbackUsd: 3_000,
    coingeckoId: "mantle-staked-ether",
  },
  {
    symbol: "cmETH",
    name: "cmETH",
    address: "0xE6829d9a7eE3040e1276Fa75293Bde931859e8fA",
    decimals: 18,
    category: "ethDerivative",
    protocol: "Mantle LSP",
    priceFallbackUsd: 3_000,
    coingeckoId: "mantle-staked-ether",
  },
  {
    symbol: "USDT",
    name: "Tether USD",
    address: "0x201EBa5CC46D216Ce6DC03F6a759e8E766e956aE",
    decimals: 6,
    category: "stablecoin",
    priceFallbackUsd: 1,
    coingeckoId: "tether",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    address: "0x09Bc4E0D864854c6aFB6eB9A9cdF58aC190D0dF9",
    decimals: 6,
    category: "stablecoin",
    priceFallbackUsd: 1,
    coingeckoId: "usd-coin",
  },
  {
    symbol: "USDe",
    name: "USDe",
    address: "0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34",
    decimals: 18,
    category: "rwaYield",
    protocol: "Ethena",
    priceFallbackUsd: 1,
    coingeckoId: "ethena-usde",
  },
  {
    symbol: "USDY",
    name: "Ondo U.S. Dollar Yield",
    address: "0x5bE26527e817998A7206475496fDE1E68957c5A6",
    decimals: 18,
    category: "rwaYield",
    protocol: "Ondo",
    priceFallbackUsd: 1.07,
    coingeckoId: "ondo-us-dollar-yield",
  },
  {
    symbol: "mUSD",
    name: "Mantle USD",
    address: "0xab575258d37EaA5C8956EfABe71F4eE8F6397cF3",
    decimals: 18,
    category: "rwaYield",
    protocol: "Ondo",
    priceFallbackUsd: 1,
    coingeckoId: null,
  },
  {
    symbol: "FBTC",
    name: "Fire Bitcoin",
    address: "0xC96dE26018A54D51c097160568752c4E3BD6C364",
    decimals: 8,
    category: "btcDerivative",
    protocol: "FBTC",
    priceFallbackUsd: 100_000,
    coingeckoId: "bitcoin",
  },
  {
    symbol: "WETH",
    name: "Ether",
    address: "0xdEAddEaDdeadDEadDEADDEAddEADDEAddead1111",
    decimals: 18,
    category: "ethDerivative",
    priceFallbackUsd: 2_500,
    coingeckoId: "ethereum",
  },
] as const;

export type MantleTokenAddress = (typeof MANTLE_TOKENS)[number]["address"];
