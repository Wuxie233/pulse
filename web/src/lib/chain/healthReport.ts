import "server-only";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  parseEventLogs,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const RPC_URL = process.env.PULSE_PROOF_RPC_URL?.trim();
const CHAIN_ID = Number(process.env.PULSE_PROOF_CHAIN_ID ?? "31337");
const CONTRACT = process.env.PULSE_HEALTHREPORT_ADDRESS?.trim() as
  | Address
  | undefined;
const AGENT_KEY = process.env.PULSE_PROOF_AGENT_KEY?.trim() as Hex | undefined;
const EXPLORER = process.env.PULSE_PROOF_EXPLORER?.trim() || null;

export const healthReportAbi = [
  {
    type: "function",
    name: "publishReport",
    stateMutability: "nonpayable",
    inputs: [
      { name: "wallet", type: "address" },
      { name: "score", type: "uint16" },
      { name: "reportHash", type: "bytes32" },
      { name: "portfolioHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getLatestReport",
    stateMutability: "view",
    inputs: [{ name: "wallet", type: "address" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "wallet", type: "address" },
          { name: "score", type: "uint16" },
          { name: "reportHash", type: "bytes32" },
          { name: "portfolioHash", type: "bytes32" },
          { name: "timestamp", type: "uint64" },
          { name: "agent", type: "address" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "getReportCount",
    stateMutability: "view",
    inputs: [{ name: "wallet", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "event",
    name: "ReportPublished",
    inputs: [
      { name: "wallet", type: "address", indexed: true },
      { name: "score", type: "uint16", indexed: false },
      { name: "reportHash", type: "bytes32", indexed: false },
      { name: "portfolioHash", type: "bytes32", indexed: false },
      { name: "timestamp", type: "uint64", indexed: false },
      { name: "agent", type: "address", indexed: false },
    ],
  },
] as const;

const proofChain = defineChain({
  id: CHAIN_ID,
  name: "Pulse Proof Chain",
  nativeCurrency: { name: "MNT", symbol: "MNT", decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL ?? "http://127.0.0.1:8545"] } },
});

export type OnChainReport = {
  wallet: string;
  score: number;
  reportHash: string;
  portfolioHash: string;
  timestamp: number;
  agent: string;
};

export type PublishResult = {
  txHash: string;
  contractAddress: string;
  chainId: number;
  reportHash: string;
  portfolioHash: string;
  publishedAt: number;
  explorer: string | null;
};

export type ReportByTxHashResult = {
  status: "verified" | "not_found" | "unconfigured" | "error";
  txHash: string;
  contractAddress: string | null;
  chainId: number;
  explorer: string | null;
  report: OnChainReport | null;
  latestReport: OnChainReport | null;
  error: string | null;
};

export function isProofConfigured(): boolean {
  return Boolean(RPC_URL && CONTRACT && AGENT_KEY);
}

function publicClient() {
  return createPublicClient({ chain: proofChain, transport: http(RPC_URL) });
}

export async function readLatestReport(
  wallet: string,
): Promise<OnChainReport | null> {
  if (!RPC_URL || !CONTRACT) return null;
  try {
    const client = publicClient();
    const count = (await client.readContract({
      address: CONTRACT,
      abi: healthReportAbi,
      functionName: "getReportCount",
      args: [wallet as Address],
    })) as bigint;
    if (count === BigInt(0)) return null;

    const report = (await client.readContract({
      address: CONTRACT,
      abi: healthReportAbi,
      functionName: "getLatestReport",
      args: [wallet as Address],
    })) as {
      wallet: string;
      score: number;
      reportHash: string;
      portfolioHash: string;
      timestamp: bigint;
      agent: string;
    };

    return {
      wallet: report.wallet,
      score: Number(report.score),
      reportHash: report.reportHash,
      portfolioHash: report.portfolioHash,
      timestamp: Number(report.timestamp) * 1000,
      agent: report.agent,
    };
  } catch {
    return null;
  }
}

export async function readReportByTxHash(
  txHash: string,
): Promise<ReportByTxHashResult> {
  const base = {
    txHash,
    contractAddress: CONTRACT ?? null,
    chainId: CHAIN_ID,
    explorer: EXPLORER,
    report: null,
    latestReport: null,
  } satisfies Omit<ReportByTxHashResult, "status" | "error">;

  if (!RPC_URL || !CONTRACT) {
    return { ...base, status: "unconfigured", error: null };
  }

  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) {
    return { ...base, status: "not_found", error: null };
  }

  try {
    const client = publicClient();
    const receipt = await client.getTransactionReceipt({ hash: txHash as Hex });
    const publishedLogs = parseEventLogs({
      abi: healthReportAbi,
      eventName: "ReportPublished",
      logs: receipt.logs.filter(
        (log) => log.address.toLowerCase() === CONTRACT.toLowerCase(),
      ),
      strict: true,
    });

    const publishedLog = publishedLogs[0];
    if (!publishedLog) {
      return { ...base, status: "not_found", error: null };
    }

    const report: OnChainReport = {
      wallet: publishedLog.args.wallet,
      score: Number(publishedLog.args.score),
      reportHash: publishedLog.args.reportHash,
      portfolioHash: publishedLog.args.portfolioHash,
      timestamp: Number(publishedLog.args.timestamp) * 1000,
      agent: publishedLog.args.agent,
    };
    const latestReport = await readLatestReport(report.wallet);

    return {
      ...base,
      status: "verified",
      report,
      latestReport,
      error: null,
    };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    const looksNotFound =
      name === "TransactionReceiptNotFoundError" ||
      message.includes("could not be found") ||
      message.includes("not found") ||
      message.includes("transaction receipt");
    if (looksNotFound) {
      return { ...base, status: "not_found", error: null };
    }
    return { ...base, status: "error", error: null };
  }
}

export async function publishReport(input: {
  wallet: string;
  score: number;
  reportHash: string;
  portfolioHash: string;
}): Promise<PublishResult> {
  if (!RPC_URL || !CONTRACT || !AGENT_KEY) {
    throw new Error("On-chain proof is not configured");
  }

  const account = privateKeyToAccount(AGENT_KEY);
  const wallet = createWalletClient({
    account,
    chain: proofChain,
    transport: http(RPC_URL),
  });
  const client = publicClient();

  const reportHash = normalizeBytes32(input.reportHash);
  const portfolioHash = normalizeBytes32(input.portfolioHash);

  const txHash = await wallet.writeContract({
    address: CONTRACT,
    abi: healthReportAbi,
    functionName: "publishReport",
    args: [
      input.wallet as Address,
      input.score,
      reportHash,
      portfolioHash,
    ],
  });

  await client.waitForTransactionReceipt({ hash: txHash });

  return {
    txHash,
    contractAddress: CONTRACT,
    chainId: CHAIN_ID,
    reportHash,
    portfolioHash,
    publishedAt: Date.now(),
    explorer: EXPLORER,
  };
}

function normalizeBytes32(value: string | null | undefined): Hex {
  if (value && /^0x[0-9a-fA-F]{64}$/.test(value)) return value as Hex;
  return `0x${"0".repeat(64)}` as Hex;
}
