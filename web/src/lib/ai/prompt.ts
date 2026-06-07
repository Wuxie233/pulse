import {
  DIMENSION_LABELS,
  type Locale,
  type Portfolio,
  type Score,
} from "@/lib/report/schema";

export const NARRATIVE_PROMPT_VERSION = "pulse-ai-report-v1";

type GroundedAsset = {
  symbol: string;
  name: string;
  category: string;
  protocol: string | null;
  usdValue: string;
  share: string;
};

type GroundedApproval = {
  token: string;
  spenderLabel: string | null;
  isUnlimited: boolean;
  ageDays: number | null;
  severity: string;
};

export type NarrativePrompt = {
  system: string;
  user: string;
};

function usd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function topAssets(portfolio: Portfolio): GroundedAsset[] {
  return [...portfolio.assets]
    .sort((a, b) => b.usdValue - a.usdValue)
    .slice(0, 5)
    .map((asset) => ({
      symbol: asset.symbol,
      name: asset.name,
      category: asset.category,
      protocol: asset.protocol,
      usdValue: usd(asset.usdValue),
      share:
        portfolio.totalUsd > 0
          ? percent(asset.usdValue / portfolio.totalUsd)
          : "0%",
    }));
}

function largestAssetShare(portfolio: Portfolio): string {
  if (portfolio.totalUsd <= 0 || portfolio.assets.length === 0) return "0%";
  const largest = Math.max(...portfolio.assets.map((asset) => asset.usdValue));
  return percent(largest / portfolio.totalUsd);
}

function unlimitedApprovals(portfolio: Portfolio): GroundedApproval[] {
  return portfolio.approvals
    .filter((approval) => approval.isUnlimited)
    .map((approval) => ({
      token: approval.token,
      spenderLabel: approval.spenderLabel,
      isUnlimited: approval.isUnlimited,
      ageDays: approval.ageDays,
      severity: approval.severity,
    }));
}

function summaryInstruction(locale: Locale): string {
  return locale === "zh"
    ? "用自然、专业的简体中文写。保留代币符号、协议名、地址和数字不变。"
    : "Write in clear, professional English.";
}

export function buildSummaryPrompt(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): NarrativePrompt {
  const top = [...portfolio.assets]
    .sort((a, b) => b.usdValue - a.usdValue)
    .slice(0, 5)
    .map((a) => {
      const share =
        portfolio.totalUsd > 0
          ? `${Math.round((a.usdValue / portfolio.totalUsd) * 100)}%`
          : "0%";
      return `${a.symbol} ${share}`;
    })
    .join(", ");

  const unlimited = portfolio.approvals.filter((a) => a.isUnlimited).length;

  const dims = score.dimensions
    .map((d) => `${DIMENSION_LABELS[d.key]} ${d.score}/100`)
    .join(", ");

  const system = [
    "You are Pulse AI, explaining a Mantle wallet risk report.",
    "Voice: editorial, calm, plain-spoken. Treat the user like an adult.",
    "Explain the deterministic score; never invent a different score or number.",
    summaryInstruction(locale),
    "Write ONLY the summary: 2 to 4 sentences of flowing prose. No JSON, no lists, no headings, no markdown.",
  ].join(" ");

  const user = [
    `Wallet ${portfolio.address} holds ${usd(portfolio.totalUsd)} across ${portfolio.assets.length} assets and ${portfolio.protocolCount} protocols.`,
    `Deterministic score ${score.overall} (${score.band}).`,
    `Top assets: ${top || "none"}.`,
    `Risk dimensions: ${dims}.`,
    `Unlimited approvals: ${unlimited}.`,
    "Write the summary now.",
  ].join("\n");

  return { system, user };
}

export function buildNarrativePrompt(
  portfolio: Portfolio,
  score: Score,
  locale: Locale = "en",
  correctiveInstruction?: string,
): NarrativePrompt {
  const grounded = {
    promptVersion: NARRATIVE_PROMPT_VERSION,
    portfolio: {
      address: portfolio.address,
      chainId: portfolio.chainId,
      totalUsd: usd(portfolio.totalUsd),
      assetCount: portfolio.assets.length,
      protocolCount: portfolio.protocolCount,
      isEmpty: portfolio.isEmpty,
      topAssets: topAssets(portfolio),
      largestAssetConcentration: largestAssetShare(portfolio),
      approvals: {
        total: portfolio.approvals.length,
        unlimitedCount: portfolio.approvals.filter(
          (approval) => approval.isUnlimited,
        ).length,
        unlimited: unlimitedApprovals(portfolio),
      },
    },
    deterministicScore: {
      overall: score.overall,
      band: score.band,
      dimensions: score.dimensions.map((dimension) => ({
        key: dimension.key,
        label: DIMENSION_LABELS[dimension.key],
        score: dimension.score,
        weight: dimension.weight,
        severity: dimension.severity,
      })),
    },
  };

  const languageInstruction =
    locale === "zh"
      ? "Write every text field in natural, professional Simplified Chinese (简体中文). Keep token symbols, protocol names, addresses, and numbers unchanged."
      : "Write every text field in clear, professional English.";

  const system = [
    "You are Pulse AI, the narrative layer for a Mantle wallet risk report.",
    "Your job is to explain a deterministic Portfolio + Score, not to score the wallet yourself.",
    "Voice: editorial, calm, plain-spoken, and direct. Treat the user like an adult.",
    "Never invent a different score, asset, approval, balance, protocol, or percentage.",
    languageInstruction,
    "Return strict JSON only. No Markdown, no code fences, no citations, no commentary outside JSON.",
    correctiveInstruction,
  ]
    .filter(Boolean)
    .join("\n");

  const shape = {
    summary: "string",
    findings: [
      {
        title: "string",
        severity: "low | medium | high | critical",
        body: "string",
        metric: { label: "string", value: "string" },
      },
    ],
    actions: [
      {
        title: "string",
        rationale: "string",
        cta: { label: "string", href: "string | null" },
      },
    ],
    categoryNotes: {
      concentration: "string",
      liquidity: "string",
      depeg: "string",
      protocol: "string",
      approval: "string",
    },
  };

  const user = [
    "Create one AiReport JSON object from the grounded wallet facts below.",
    "Required exact shape:",
    JSON.stringify(shape, null, 2),
    "Rules:",
    "- findings must contain 1 to 5 items.",
    "- actions must contain 1 to 5 items.",
    "- severity must be exactly one of low, medium, high, critical.",
    "- metric may be an object or null. cta may be an object or null.",
    "- Every finding and action must be grounded in the facts below.",
    `- Explain the deterministic score exactly as given: overall ${score.overall}, band ${score.band}.`,
    "- Include real numbers where useful: total value, top asset shares, concentration, approval counts, and unlimited approvals.",
    "- If a CTA is not an actual available URL, use null or an object with href null.",
    "Grounded facts:",
    JSON.stringify(grounded, null, 2),
  ].join("\n\n");

  return { system, user };
}
