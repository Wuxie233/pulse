/**
 * Illustrative sample report.
 *
 * Used for: (1) building and previewing the /scan UI without a live backend,
 * and (2) the "Try a sample wallet" demo entry until the live scan path is
 * wired. Every number here is illustrative, not a real on-chain read — the
 * `meta.source` field is "sample" so the UI can label it honestly.
 *
 * The data layer will later supply a verified real Mantle address for the
 * production demo; this object is the offline stand-in shaped to schema.ts.
 */

import {
  bandForScore,
  DIMENSION_LABELS,
  DIMENSION_WEIGHTS,
  type Report,
} from "@/lib/report/schema";

const SAMPLE_ADDRESS = "0x1111111111111111111111111111111111111111";
const MANTLE_MAINNET = 5000;
const NOW = 1_748_000_000_000; // fixed timestamp so the sample is deterministic

const overall = 82;

export const sampleReport: Report = {
  address: SAMPLE_ADDRESS,
  chainId: MANTLE_MAINNET,
  scannedAt: NOW,
  portfolio: {
    address: SAMPLE_ADDRESS,
    chainId: MANTLE_MAINNET,
    snapshotAt: NOW,
    totalUsd: 184_920,
    protocolCount: 4,
    isEmpty: false,
    assets: [
      {
        symbol: "mETH",
        name: "Mantle Staked Ether",
        address: "0xcDA86A272531e8640cD7F1a92c01839911B90bb0",
        category: "ethDerivative",
        balance: "32000000000000000000",
        decimals: 18,
        amount: 32,
        priceUsd: 3120,
        usdValue: 99_840,
        protocol: "Mantle LSP",
      },
      {
        symbol: "USDY",
        name: "Ondo US Dollar Yield",
        address: "0x5bE26527e817998A7206475496fDE1E68957c5A6",
        category: "rwaYield",
        balance: "45000000000000000000000",
        decimals: 18,
        amount: 45_000,
        priceUsd: 1.07,
        usdValue: 48_150,
        protocol: "Ondo",
      },
      {
        symbol: "USDe",
        name: "Ethena USDe",
        address: "0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34",
        category: "rwaYield",
        balance: "21000000000000000000000",
        decimals: 18,
        amount: 21_000,
        priceUsd: 1.0,
        usdValue: 21_000,
        protocol: "Ethena",
      },
      {
        symbol: "fBTC",
        name: "Function BTC",
        address: "0xC96dE26018A54D51c097160568752c4E3BD6C364",
        category: "btcDerivative",
        balance: "9300000",
        decimals: 8,
        amount: 0.093,
        priceUsd: 64_200,
        usdValue: 5_970,
        protocol: "FBTC",
      },
    ],
    approvals: [
      {
        token: "USDY",
        tokenAddress: "0x5bE26527e817998A7206475496fDE1E68957c5A6",
        spender: "0x4444444444444444444444444444444444444444",
        spenderLabel: "Unknown router",
        allowance:
          "115792089237316195423570985008687907853269984665640564039457584007913129639935",
        isUnlimited: true,
        ageDays: 214,
        severity: "high",
      },
      {
        token: "mETH",
        tokenAddress: "0xcDA86A272531e8640cD7F1a92c01839911B90bb0",
        spender: "0x5555555555555555555555555555555555555555",
        spenderLabel: "Lendle Market",
        allowance: "50000000000000000000",
        isUnlimited: false,
        ageDays: 31,
        severity: "low",
      },
    ],
  },
  score: {
    overall,
    band: bandForScore(overall),
    dimensions: [
      {
        key: "concentration",
        label: DIMENSION_LABELS.concentration,
        score: 61,
        weight: DIMENSION_WEIGHTS.concentration,
        severity: "medium",
      },
      {
        key: "liquidity",
        label: DIMENSION_LABELS.liquidity,
        score: 88,
        weight: DIMENSION_WEIGHTS.liquidity,
        severity: "low",
      },
      {
        key: "depeg",
        label: DIMENSION_LABELS.depeg,
        score: 79,
        weight: DIMENSION_WEIGHTS.depeg,
        severity: "low",
      },
      {
        key: "protocol",
        label: DIMENSION_LABELS.protocol,
        score: 90,
        weight: DIMENSION_WEIGHTS.protocol,
        severity: "low",
      },
      {
        key: "approval",
        label: DIMENSION_LABELS.approval,
        score: 54,
        weight: DIMENSION_WEIGHTS.approval,
        severity: "high",
      },
    ],
  },
  ai: {
    summary:
      "A healthy, yield-heavy Mantle wallet whose biggest real risk is not its assets but one unlimited approval and a single position carrying over half the book.",
    findings: [
      {
        title: "One position carries the wallet",
        severity: "medium",
        body: "mETH is 54% of total value. A staked-ETH derivative is reasonable to hold, but a drawdown or a discount on the mETH/ETH rate would move the whole portfolio at once.",
        metric: { label: "mETH share", value: "54%" },
      },
      {
        title: "An unlimited approval is still open",
        severity: "high",
        body: "An unlimited USDY allowance to an unrecognized router has been live for 214 days. If that contract is ever compromised, the entire USDY balance is reachable without another signature.",
        metric: { label: "Exposed", value: "$48,150" },
      },
      {
        title: "Yield is diversified across issuers",
        severity: "low",
        body: "RWA yield is split between Ondo USDY and Ethena USDe rather than concentrated in one issuer, which softens single-protocol depeg risk.",
        metric: { label: "RWA issuers", value: "2" },
      },
    ],
    actions: [
      {
        title: "Revoke the unlimited USDY approval",
        rationale:
          "The spender is unrecognized and the allowance is unlimited and old. Revoking removes the largest single point of failure in the wallet.",
        cta: { label: "Open revoke tool", href: null },
      },
      {
        title: "Trim mETH concentration",
        rationale:
          "Bringing mETH under 40% of the book reduces how much a single rate move can swing total value.",
        cta: null,
      },
      {
        title: "Set a depeg watch on USDe",
        rationale:
          "USDe is yield-bearing and synthetic; a price alert lets you react before a depeg rather than after.",
        cta: { label: "Add watch", href: null },
      },
    ],
    categoryNotes: {
      concentration:
        "mETH dominates at 54% of value; the rest is reasonably spread.",
      liquidity:
        "All positions sit in deep Mantle markets with healthy exit depth.",
      depeg:
        "USDY and USDe are both yield-bearing; historical deviation is small but non-zero.",
      protocol:
        "Exposure is to audited, established Mantle protocols with multi-month track records.",
      approval:
        "One unlimited, aged approval to an unknown spender is the dominant approval risk.",
    },
  },
  proof: { status: "unpublished" },
  meta: {
    source: "sample",
    aiModel: null,
    aiFallback: false,
    reportHash: null,
  },
};
