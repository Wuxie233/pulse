/**
 * Demo wallet registry — the entire scan experience runs on these pre-baked
 * reports. No chain reads, no runtime AI calls: the demo is deterministic and
 * cannot error on missing data. (Data-fidelity decision: demo-only path.)
 *
 * `getDemoReport(address)` always returns a renderable report:
 *   - a known demo wallet -> its curated report
 *   - any other address    -> the healthy sample, re-stamped to that address
 * so pasting any string still produces a complete, honest ("sample") report.
 */

import { sampleReport } from "@/lib/report/sample";
import {
  bandForScore,
  DIMENSION_LABELS,
  DIMENSION_WEIGHTS,
  type Report,
} from "@/lib/report/schema";

export type DemoWallet = {
  address: string;
  /** Short label for the picker / sample button. */
  label: string;
  /** One-line description of what this wallet demonstrates. */
  blurb: string;
  report: Report;
};

const RISKY_ADDRESS = "0x2222222222222222222222222222222222222222";
const MANTLE_MAINNET = 5000;
const RISKY_AT = 1_748_000_000_000;
const riskyOverall = 34;

/** A deliberately unhealthy wallet, to show the product's range in a demo. */
const riskyReport: Report = {
  address: RISKY_ADDRESS,
  chainId: MANTLE_MAINNET,
  scannedAt: RISKY_AT,
  portfolio: {
    address: RISKY_ADDRESS,
    chainId: MANTLE_MAINNET,
    snapshotAt: RISKY_AT,
    totalUsd: 61_400,
    protocolCount: 2,
    isEmpty: false,
    assets: [
      {
        symbol: "USDe",
        name: "Ethena USDe",
        address: "0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34",
        category: "rwaYield",
        balance: "52000000000000000000000",
        decimals: 18,
        amount: 52_000,
        priceUsd: 0.978,
        usdValue: 50_856,
        protocol: "Ethena",
      },
      {
        symbol: "mETH",
        name: "Mantle Staked Ether",
        address: "0xcDA86A272531e8640cD7F1a92c01839911B90bb0",
        category: "ethDerivative",
        balance: "3380000000000000000",
        decimals: 18,
        amount: 3.38,
        priceUsd: 3120,
        usdValue: 10_545,
        protocol: "Mantle LSP",
      },
    ],
    approvals: [
      {
        token: "USDe",
        tokenAddress: "0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34",
        spender: "0x6666666666666666666666666666666666666666",
        spenderLabel: "Unknown contract",
        allowance:
          "115792089237316195423570985008687907853269984665640564039457584007913129639935",
        isUnlimited: true,
        ageDays: 402,
        severity: "critical",
      },
      {
        token: "USDe",
        tokenAddress: "0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34",
        spender: "0x7777777777777777777777777777777777777777",
        spenderLabel: "Unknown router",
        allowance:
          "115792089237316195423570985008687907853269984665640564039457584007913129639935",
        isUnlimited: true,
        ageDays: 96,
        severity: "high",
      },
    ],
  },
  score: {
    overall: riskyOverall,
    band: bandForScore(riskyOverall),
    dimensions: [
      {
        key: "concentration",
        label: DIMENSION_LABELS.concentration,
        score: 22,
        weight: DIMENSION_WEIGHTS.concentration,
        severity: "critical",
      },
      {
        key: "liquidity",
        label: DIMENSION_LABELS.liquidity,
        score: 64,
        weight: DIMENSION_WEIGHTS.liquidity,
        severity: "medium",
      },
      {
        key: "depeg",
        label: DIMENSION_LABELS.depeg,
        score: 38,
        weight: DIMENSION_WEIGHTS.depeg,
        severity: "high",
      },
      {
        key: "protocol",
        label: DIMENSION_LABELS.protocol,
        score: 71,
        weight: DIMENSION_WEIGHTS.protocol,
        severity: "low",
      },
      {
        key: "approval",
        label: DIMENSION_LABELS.approval,
        score: 12,
        weight: DIMENSION_WEIGHTS.approval,
        severity: "critical",
      },
    ],
  },
  ai: {
    summary:
      "A fragile wallet: almost everything is in one synthetic dollar that is trading below peg, and two unlimited approvals leave the whole balance one bad contract away from being drained.",
    findings: [
      {
        title: "Nearly everything is in one asset",
        severity: "critical",
        body: "USDe is 83% of total value. Single-asset concentration this high means any depeg or issuer problem hits almost the entire wallet at once, with nothing to cushion it.",
        metric: { label: "USDe share", value: "83%" },
      },
      {
        title: "The main holding is below peg",
        severity: "high",
        body: "USDe is quoting at $0.978. For a synthetic dollar that is a live deviation, not noise. Combined with the concentration, the depeg risk is the wallet's defining problem right now.",
        metric: { label: "USDe price", value: "$0.978" },
      },
      {
        title: "Two unlimited approvals are open",
        severity: "critical",
        body: "Both an unknown contract (402 days old) and an unknown router hold unlimited USDe allowances. Either one, if compromised, can move the entire USDe balance with no further signature.",
        metric: { label: "Exposed", value: "$50,856" },
      },
    ],
    actions: [
      {
        title: "Revoke both unlimited USDe approvals now",
        rationale:
          "This is the highest-leverage action in the wallet: two unknown spenders currently have unlimited reach over 83% of the book.",
        cta: { label: "Open revoke tool", href: null },
      },
      {
        title: "Diversify out of single-asset concentration",
        rationale:
          "Moving a portion of USDe into a second asset class reduces how much a single depeg can erase.",
        cta: null,
      },
      {
        title: "Set a hard depeg alert on USDe",
        rationale:
          "USDe is already off peg; an alert at a tighter threshold gives a chance to act before further slippage.",
        cta: { label: "Add watch", href: null },
      },
    ],
    categoryNotes: {
      concentration:
        "83% of value sits in a single synthetic-dollar position; this dominates the score.",
      liquidity:
        "Exit depth is adequate but would thin out quickly if a depeg triggered a rush.",
      depeg:
        "USDe is below peg at $0.978 and is also the concentrated position, compounding the risk.",
      protocol:
        "The underlying protocols are established; protocol risk is not the main concern here.",
      approval:
        "Two unlimited approvals to unknown spenders make this the most dangerous dimension.",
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

/** The wallets offered behind the "Try a sample wallet" entry. */
export const DEMO_WALLETS: DemoWallet[] = [
  {
    address: sampleReport.address,
    label: "Healthy yield wallet",
    blurb: "Diversified Mantle RWA + staking, one approval to clean up.",
    report: sampleReport,
  },
  {
    address: RISKY_ADDRESS,
    label: "Overexposed wallet",
    blurb: "Concentrated in a depegging asset with unlimited approvals.",
    report: riskyReport,
  },
];

/** Primary demo wallet used by the one-click "Try a sample wallet" button. */
export const PRIMARY_DEMO_ADDRESS = sampleReport.address;

/**
 * A real, funded Mantle mainnet address used for the "live" sample entry.
 * Scanning this runs the real on-chain pipeline (not pre-baked demo data).
 * Verified to hold real RWA/yield positions on Mantle.
 */
export const LIVE_SAMPLE_ADDRESS =
  "0x588846213A30fd36244e0ae0eBB2374516dA836C";

function normalize(address: string): string {
  return address.trim().toLowerCase();
}

/**
 * Always returns a renderable report. Known demo wallets return their curated
 * report; anything else returns the healthy sample re-stamped to that address.
 */
export function getDemoReport(address: string): Report {
  const key = normalize(address);
  const match = DEMO_WALLETS.find((w) => normalize(w.address) === key);
  if (match) return match.report;

  return {
    ...sampleReport,
    address,
    portfolio: { ...sampleReport.portfolio, address },
  };
}
