/**
 * Pulse report contract — single source of truth shared by the data layer,
 * AI/scoring layer, the /api/scan route, and the /scan report UI.
 *
 * Mirrors docs/product-spec.md (risk model, output schema) and
 * docs/design-system.md (asset category + risk severity semantics).
 *
 * Keep this file dependency-light: only `zod`. Both the server (Node) and
 * client (React) import the inferred types from here.
 */

import { z } from "zod";

/** 0x-prefixed address, normalized lowercase elsewhere. */
export const addressSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{40}$/, "must be a 0x-prefixed 20-byte address");

/** Asset category — semantic, matches design-system.md data-viz colors. */
export const assetCategorySchema = z.enum([
  "stablecoin",
  "ethDerivative",
  "btcDerivative",
  "rwaYield",
  "lp",
  "governance",
  "unknown",
]);
export type AssetCategory = z.infer<typeof assetCategorySchema>;

/** Risk severity — semantic, used on score, findings, approvals, firewall. */
export const severitySchema = z.enum(["low", "medium", "high", "critical"]);
export type Severity = z.infer<typeof severitySchema>;

/** The five deterministic risk dimensions. */
export const dimensionKeySchema = z.enum([
  "concentration",
  "liquidity",
  "depeg",
  "protocol",
  "approval",
]);
export type DimensionKey = z.infer<typeof dimensionKeySchema>;

/** One held position. `balance` is a base-unit string to stay bigint-safe. */
export const assetSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  address: addressSchema,
  category: assetCategorySchema,
  /** Raw base-unit amount as a decimal string (e.g. wei). */
  balance: z.string(),
  decimals: z.number().int().min(0).max(36),
  /** Human-readable token amount (already divided by 10^decimals). */
  amount: z.number().nonnegative(),
  priceUsd: z.number().nonnegative(),
  usdValue: z.number().nonnegative(),
  /** Optional protocol this position belongs to (e.g. "Lendle", "Ondo"). */
  protocol: z.string().nullable().default(null),
});
export type Asset = z.infer<typeof assetSchema>;

/** One open ERC-20 approval (allowance) that is still live. */
export const approvalSchema = z.object({
  token: z.string(),
  tokenAddress: addressSchema,
  spender: addressSchema,
  /** Human label for the spender if known (protocol/router/unknown). */
  spenderLabel: z.string().nullable().default(null),
  /** Allowance as a base-unit string; `isUnlimited` flags max-uint approvals. */
  allowance: z.string(),
  isUnlimited: z.boolean(),
  /** Age of the approval in days, if derivable. */
  ageDays: z.number().nonnegative().nullable().default(null),
  severity: severitySchema,
});
export type Approval = z.infer<typeof approvalSchema>;

/** Portfolio snapshot — the deterministic input the data layer produces. */
export const portfolioSchema = z.object({
  address: addressSchema,
  chainId: z.number().int(),
  /** Unix ms when the snapshot was taken. */
  snapshotAt: z.number().int(),
  totalUsd: z.number().nonnegative(),
  assets: z.array(assetSchema),
  approvals: z.array(approvalSchema),
  /** Count of distinct protocols with exposure. */
  protocolCount: z.number().int().nonnegative(),
  /** True when the wallet has no readable RWA/yield positions. */
  isEmpty: z.boolean(),
});
export type Portfolio = z.infer<typeof portfolioSchema>;

/** One scored risk dimension (0-100, higher = healthier). */
export const dimensionScoreSchema = z.object({
  key: dimensionKeySchema,
  label: z.string(),
  score: z.number().min(0).max(100),
  weight: z.number().min(0).max(100),
  severity: severitySchema,
});
export type DimensionScore = z.infer<typeof dimensionScoreSchema>;

export const healthBandSchema = z.enum([
  "Healthy",
  "Watch",
  "Strained",
  "Critical",
]);
export type HealthBand = z.infer<typeof healthBandSchema>;

/** Overall score block. */
export const scoreSchema = z.object({
  overall: z.number().min(0).max(100),
  band: healthBandSchema,
  dimensions: z.array(dimensionScoreSchema).length(5),
});
export type Score = z.infer<typeof scoreSchema>;

/** A metric chip attached to a finding. */
export const findingMetricSchema = z.object({
  label: z.string(),
  value: z.string(),
});

/** AI finding — editorial, derived from the deterministic engine. */
export const findingSchema = z.object({
  title: z.string(),
  severity: severitySchema,
  body: z.string(),
  metric: findingMetricSchema.nullable().default(null),
});
export type Finding = z.infer<typeof findingSchema>;

/** AI action item with an optional CTA. */
export const actionSchema = z.object({
  title: z.string(),
  rationale: z.string(),
  cta: z
    .object({
      label: z.string(),
      href: z.string().nullable(),
    })
    .nullable()
    .default(null),
});
export type Action = z.infer<typeof actionSchema>;

/** The strict JSON the AI layer must return (validated, single retry). */
export const aiReportSchema = z.object({
  summary: z.string(),
  findings: z.array(findingSchema).min(1).max(5),
  actions: z.array(actionSchema).min(1).max(5),
  categoryNotes: z.object({
    concentration: z.string(),
    liquidity: z.string(),
    depeg: z.string(),
    protocol: z.string(),
    approval: z.string(),
  }),
});
export type AiReport = z.infer<typeof aiReportSchema>;

/** On-chain proof block; unpublished until the user publishes. */
export const proofSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("unpublished") }),
  z.object({
    status: z.literal("published"),
    txHash: z.string(),
    contractAddress: addressSchema,
    network: z.string(),
    chainId: z.number().int(),
    reportHash: z.string(),
    portfolioHash: z.string(),
    publishedAt: z.number().int(),
  }),
]);
export type Proof = z.infer<typeof proofSchema>;

/** Provenance / quality flags so the UI can be honest about data fidelity. */
export const reportMetaSchema = z.object({
  /** "live" = real on-chain read; "sample" = illustrative demo data. */
  source: z.enum(["live", "sample"]),
  /** AI model id that produced the narrative, or null on fallback. */
  aiModel: z.string().nullable().default(null),
  /** True when the AI narrative is the deterministic fallback, not a model. */
  aiFallback: z.boolean().default(false),
  /** Canonical report hash (keccak of canonicalized report), if computed. */
  reportHash: z.string().nullable().default(null),
});
export type ReportMeta = z.infer<typeof reportMetaSchema>;

/** The full report returned by /api/scan and rendered by /scan/[address]. */
export const reportSchema = z.object({
  address: addressSchema,
  chainId: z.number().int(),
  scannedAt: z.number().int(),
  portfolio: portfolioSchema,
  score: scoreSchema,
  ai: aiReportSchema.nullable(),
  proof: proofSchema,
  meta: reportMetaSchema,
});
export type Report = z.infer<typeof reportSchema>;

/** Supported UI + narrative locales. */
export const localeSchema = z.enum(["en", "zh"]);
export type Locale = z.infer<typeof localeSchema>;

/** Request body for POST /api/scan. */
export const scanRequestSchema = z.object({
  address: addressSchema,
  locale: localeSchema.default("en"),
});
export type ScanRequest = z.infer<typeof scanRequestSchema>;

/** Request body for POST /api/narrative (on-demand AI read). */
export const aiGatewaySchema = z.object({
  baseURL: z.string().url(),
  apiKey: z.string().min(1),
  model: z.string().trim().min(1).optional(),
});
export type AiGateway = z.infer<typeof aiGatewaySchema>;

export const narrativeRequestSchema = z.object({
  address: addressSchema,
  locale: localeSchema.default("en"),
  gateway: aiGatewaySchema.optional(),
});
export type NarrativeRequest = z.infer<typeof narrativeRequestSchema>;

/** Response from POST /api/narrative. */
export const narrativeResponseSchema = z.object({
  ai: aiReportSchema,
  aiModel: z.string().nullable(),
  aiFallback: z.boolean(),
});
export type NarrativeResponse = z.infer<typeof narrativeResponseSchema>;

/** Static dimension weights (sum = 100). Source of truth for scoring. */
export const DIMENSION_WEIGHTS: Record<DimensionKey, number> = {
  concentration: 25,
  liquidity: 15,
  depeg: 20,
  protocol: 25,
  approval: 15,
};

/** Human labels for each dimension. */
export const DIMENSION_LABELS: Record<DimensionKey, string> = {
  concentration: "Concentration",
  liquidity: "Liquidity",
  depeg: "Depeg / Oracle",
  protocol: "Protocol",
  approval: "Approval",
};

/** Map an overall 0-100 score to its health band. */
export function bandForScore(score: number): HealthBand {
  if (score >= 85) return "Healthy";
  if (score >= 65) return "Watch";
  if (score >= 40) return "Strained";
  return "Critical";
}
