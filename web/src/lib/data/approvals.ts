import { erc20Abi, maxUint256, type Address } from "viem";

import { mantleClient } from "@/lib/data/mantle";
import type { MantleToken } from "@/lib/data/tokens";
import type { Approval, Severity } from "@/lib/report/schema";

type Spender = {
  address: Address;
  label: string;
  known: boolean;
};

const UNLIMITED_THRESHOLD = maxUint256 / BigInt(2);

export const KNOWN_MANTLE_SPENDERS = [
  {
    address: "0xeaEE7EE68874218c3558b40063c42B82D3E7232a",
    label: "Merchant Moe MoeRouter",
    known: true,
  },
  {
    address: "0x013e138EF6008ae5FDFDE29700e3f2Bc61d21E3a",
    label: "Merchant Moe LB Router V2.2",
    known: true,
  },
  {
    address: "0x319B69888b0d11cEC22caA5034e25FfFBDc88421",
    label: "Agni SwapRouter",
    known: true,
  },
  {
    address: "0x218bf598D1453383e2F4AA7b14fFB9BfB102D637",
    label: "Agni PositionManager",
    known: true,
  },
  {
    address: "0x5989FB161568b9F133eDf5Cf6787f5597762797F",
    label: "FusionX SwapRouter",
    known: true,
  },
  {
    address: "0xCFa5aE7c2CE8Fadc6426C1ff872cA45378Fb7cF3",
    label: "Lendle LendingPool",
    known: true,
  },
  {
    address: "0x458F293454fE0d67EC0655f3672301301DD51422",
    label: "Aave V3 Pool",
    known: true,
  },
  {
    address: "0x9C6cCAC66b1c9AbA4855e2dD284b9e16e41E06eA",
    label: "Aave V3 WETHGateway",
    known: true,
  },
  {
    address: "0xEcbE4A2519f1e26df8Dfde95a4a2b89DE832896C",
    label: "Minterest mUSDC market",
    known: true,
  },
  {
    address: "0x66DBC77A4E6F3290493894Fc8e18F91C4F0ca854",
    label: "Minterest mUSDT market",
    known: true,
  },
  {
    address: "0x5edBD8808F48Ffc9e6D4c0D6845e0A0B4711FD5c",
    label: "Minterest mUSDY market",
    known: true,
  },
  {
    address: "0x6Cc1560EFe633E8799226c87c45981ef93cFa617",
    label: "Minterest mWMNT market",
    known: true,
  },
  {
    address: "0x27272698e0962a4BDF33F70a53D6AEa3fEF217C4",
    label: "Minterest mFBTC market",
    known: true,
  },
  {
    address: "0x5aA322875a7c089c1dB8aE67b6fC5AbD11cf653d",
    label: "Minterest mmETH market",
    known: true,
  },
  {
    address: "0xBADc72654ACe6ed707fD6833037586f3dc867e0b",
    label: "Minterest mcmETH market",
    known: true,
  },
  {
    address: "0x7c9C6F5BEd9Cfe5B9070C7D3322CF39eAD2F9492",
    label: "Aurelius Lending Pool",
    known: true,
  },
] as const satisfies readonly Spender[];

const APPROVAL_EVENT = {
  type: "event",
  name: "Approval",
  inputs: [
    { name: "owner", type: "address", indexed: true },
    { name: "spender", type: "address", indexed: true },
    { name: "value", type: "uint256", indexed: false },
  ],
} as const;

async function approvalAgeDays(
  owner: Address,
  spender: Address,
  tokenAddress: Address,
): Promise<number | null> {
  try {
    const logs = await mantleClient.getLogs({
      address: tokenAddress,
      event: APPROVAL_EVENT,
      args: { owner, spender },
      fromBlock: BigInt(0),
      toBlock: "latest",
    });
    const last = logs.at(-1);
    if (!last) return null;
    const block = await mantleClient.getBlock({ blockNumber: last.blockNumber });
    const ageMs = Date.now() - Number(block.timestamp) * 1000;
    return Math.max(0, Math.floor(ageMs / 86_400_000));
  } catch {
    return null;
  }
}

export async function scanApprovals(
  owner: Address,
  heldTokens: readonly MantleToken[],
): Promise<Approval[]> {
  if (heldTokens.length === 0) return [];

  const contracts = heldTokens.flatMap((token) =>
    KNOWN_MANTLE_SPENDERS.map((spender) => ({
      address: token.address,
      abi: erc20Abi,
      functionName: "allowance",
      args: [owner, spender.address],
    })),
  );

  const results = await mantleClient.multicall({
    allowFailure: true,
    contracts,
  });

  const active = results.flatMap((result, index): Approval[] => {
    if (
      result.status !== "success" ||
      typeof result.result !== "bigint" ||
      result.result === BigInt(0)
    ) {
      return [];
    }

    const token = heldTokens[Math.floor(index / KNOWN_MANTLE_SPENDERS.length)];
    const spender = KNOWN_MANTLE_SPENDERS[index % KNOWN_MANTLE_SPENDERS.length];
    if (!token || !spender) return [];

    const allowance = result.result;
    const isUnlimited = allowance >= UNLIMITED_THRESHOLD;

    return [
      {
        token: token.symbol,
        tokenAddress: token.address,
        spender: spender.address,
        spenderLabel: spender.label,
        allowance: allowance.toString(),
        isUnlimited,
        ageDays: null,
        severity: severityForAllowance(isUnlimited, spender.known),
      },
    ];
  });

  return Promise.all(
    active.map(async (approval) => ({
      ...approval,
      ageDays: await approvalAgeDays(
        owner,
        approval.spender as Address,
        approval.tokenAddress as Address,
      ),
    })),
  );
}

function severityForAllowance(isUnlimited: boolean, isKnownSpender: boolean): Severity {
  if (isUnlimited && !isKnownSpender) return "critical";
  if (isUnlimited) return "medium";
  if (!isKnownSpender) return "high";
  return "low";
}
