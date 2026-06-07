/**
 * Deterministic risk scoring — the AI never sets the score, this does.
 *
 * Five dimensions (product-spec.md risk model), each 0-100 where higher is
 * healthier, blended by fixed weights into an overall 0-100 score. Pure
 * functions only: same Portfolio in => same Score out, no AI, no network.
 */

import {
  bandForScore,
  DIMENSION_LABELS,
  DIMENSION_WEIGHTS,
  type DimensionKey,
  type DimensionScore,
  type Portfolio,
  type Score,
  type Severity,
} from "@/lib/report/schema";

/** Map a 0-100 dimension score to a severity bucket (lower score = worse). */
function severityForScore(score: number): Severity {
  if (score >= 75) return "low";
  if (score >= 50) return "medium";
  if (score >= 30) return "high";
  return "critical";
}

function clamp(n: number, lo = 0, hi = 100): number {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Concentration: penalize a large share of value in a single asset and in a
 * single protocol. 100 = well spread, low = one position dominates.
 */
function scoreConcentration(p: Portfolio): number {
  if (p.isEmpty || p.totalUsd <= 0) return 100;

  const byAsset = p.assets.reduce((max, a) => Math.max(max, a.usdValue), 0);
  const topAssetShare = byAsset / p.totalUsd;

  const protocolTotals = new Map<string, number>();
  for (const a of p.assets) {
    const key = a.protocol ?? a.symbol;
    protocolTotals.set(key, (protocolTotals.get(key) ?? 0) + a.usdValue);
  }
  const topProtocolShare =
    Math.max(0, ...protocolTotals.values()) / p.totalUsd;

  // Blend asset + protocol concentration; >40% starts to bite, 80%+ is severe.
  const worst = Math.max(topAssetShare, topProtocolShare);
  // 0% share -> 100, 40% -> ~85, 60% -> ~62, 80% -> ~38, 100% -> ~15.
  const score = 100 - Math.pow(worst, 1.3) * 100 * 0.9;
  return clamp(Math.round(score));
}

/**
 * Liquidity: lightweight proxy. More distinct positions and more protocols
 * imply more exit routes. Single-asset wallets score lower.
 */
function scoreLiquidity(p: Portfolio): number {
  if (p.isEmpty) return 100;
  const positions = p.assets.length;
  const protocols = Math.max(1, p.protocolCount);
  // 1 position -> ~58, 2 -> ~72, 3 -> ~82, 4 -> ~88, plateau near 92.
  const base = 92 - 92 / (positions + 1.2);
  const protocolBonus = Math.min(8, (protocols - 1) * 3);
  return clamp(Math.round(base + protocolBonus));
}

/**
 * Depeg / oracle: stablecoins and yield-bearing dollar assets carry depeg
 * risk weighted by their share. A position quoting off $1.00 is penalized.
 */
function scoreDepeg(p: Portfolio): number {
  if (p.isEmpty || p.totalUsd <= 0) return 100;
  let pegExposedUsd = 0;
  let deviationPenalty = 0;

  for (const a of p.assets) {
    const isPegged = a.category === "stablecoin" || a.category === "rwaYield";
    if (!isPegged) continue;
    pegExposedUsd += a.usdValue;
    // Deviation of the quoted price from $1.00, weighted by position size.
    const deviation = Math.abs(a.priceUsd - 1) / 1;
    deviationPenalty += deviation * (a.usdValue / p.totalUsd) * 100;
  }

  const pegShare = pegExposedUsd / p.totalUsd;
  // Base risk from simply being pegged-heavy, plus live deviation penalty.
  const baseRisk = pegShare * 18; // full peg exposure costs ~18 pts baseline
  const score = 100 - baseRisk - deviationPenalty * 6;
  return clamp(Math.round(score));
}

/**
 * Protocol: reward known/labelled protocols over unknown exposure.
 */
function scoreProtocol(p: Portfolio): number {
  if (p.isEmpty || p.totalUsd <= 0) return 100;
  let knownUsd = 0;
  for (const a of p.assets) {
    const known = a.protocol != null && a.category !== "unknown";
    if (known) knownUsd += a.usdValue;
  }
  const knownShare = knownUsd / p.totalUsd;
  // Fully known -> ~92; fully unknown -> ~45.
  const score = 45 + knownShare * 47;
  return clamp(Math.round(score));
}

/**
 * Approval: open ERC-20 allowances are liabilities. Unlimited + unknown +
 * old approvals are the worst. Score drops with count and severity.
 */
function scoreApproval(p: Portfolio): number {
  if (p.approvals.length === 0) return 100;
  let penalty = 0;
  for (const ap of p.approvals) {
    let p1 = ap.isUnlimited ? 26 : 8;
    if (ap.severity === "critical") p1 += 16;
    else if (ap.severity === "high") p1 += 10;
    else if (ap.severity === "medium") p1 += 4;
    if (ap.spenderLabel == null || /unknown/i.test(ap.spenderLabel)) p1 += 8;
    if ((ap.ageDays ?? 0) > 180) p1 += 4;
    penalty += p1;
  }
  return clamp(Math.round(100 - penalty));
}

const SCORERS: Record<DimensionKey, (p: Portfolio) => number> = {
  concentration: scoreConcentration,
  liquidity: scoreLiquidity,
  depeg: scoreDepeg,
  protocol: scoreProtocol,
  approval: scoreApproval,
};

const DIMENSION_ORDER: DimensionKey[] = [
  "concentration",
  "liquidity",
  "depeg",
  "protocol",
  "approval",
];

/** Compute the full deterministic Score for a portfolio. */
export function scorePortfolio(portfolio: Portfolio): Score {
  const dimensions: DimensionScore[] = DIMENSION_ORDER.map((key) => {
    const raw = SCORERS[key](portfolio);
    return {
      key,
      label: DIMENSION_LABELS[key],
      score: raw,
      weight: DIMENSION_WEIGHTS[key],
      severity: severityForScore(raw),
    };
  });

  const weightTotal = dimensions.reduce((s, d) => s + d.weight, 0);
  const weighted =
    dimensions.reduce((s, d) => s + d.score * d.weight, 0) / weightTotal;
  const overall = clamp(Math.round(weighted));

  return {
    overall,
    band: bandForScore(overall),
    dimensions,
  };
}
