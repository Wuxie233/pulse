/**
 * Report assembler: ties the data layer (Portfolio), the deterministic scoring
 * layer (Score), and the AI narrative layer (AiReport) into one schema-valid
 * Report, plus a canonical keccak reportHash for the on-chain proof step.
 *
 * Server-only.
 */
import "server-only";

import { getPortfolio } from "@/lib/data/portfolio";
import { generateNarrative } from "@/lib/ai/narrative";
import type { AiGatewayOverride } from "@/lib/ai/client";
import { scorePortfolio } from "@/lib/scoring/score";
import { hashOf } from "@/lib/report/hash";
import {
  reportSchema,
  type AiReport,
  type Locale,
  type Report,
} from "@/lib/report/schema";

export async function buildBaseReport(address: string): Promise<Report> {
  const portfolio = await getPortfolio(address);
  const score = scorePortfolio(portfolio);
  const portfolioHash = hashOf(portfolio);

  const report: Report = {
    address: portfolio.address,
    chainId: portfolio.chainId,
    scannedAt: Date.now(),
    portfolio,
    score,
    ai: null,
    proof: { status: "unpublished" },
    meta: {
      source: "live",
      aiModel: null,
      aiFallback: false,
      reportHash: null,
    },
  };

  report.meta.reportHash = hashOf({ ...report, portfolioHash });
  return reportSchema.parse(report);
}

export type NarrativeOutcome = {
  ai: AiReport;
  aiModel: string | null;
  aiFallback: boolean;
};

export async function generateReportNarrative(
  address: string,
  locale: Locale = "en",
  gateway?: AiGatewayOverride,
): Promise<NarrativeOutcome> {
  const portfolio = await getPortfolio(address);
  const score = scorePortfolio(portfolio);
  const narrative = await generateNarrative(portfolio, score, locale, gateway);
  return {
    ai: narrative.report,
    aiModel: narrative.model,
    aiFallback: narrative.fallback,
  };
}

export async function buildReport(
  address: string,
  locale: Locale = "en",
): Promise<Report> {
  const portfolio = await getPortfolio(address);
  const score = scorePortfolio(portfolio);
  const narrative = await generateNarrative(portfolio, score, locale);

  const portfolioHash = hashOf(portfolio);

  const report: Report = {
    address: portfolio.address,
    chainId: portfolio.chainId,
    scannedAt: Date.now(),
    portfolio,
    score,
    ai: narrative.report,
    proof: { status: "unpublished" },
    meta: {
      source: "live",
      aiModel: narrative.model,
      aiFallback: narrative.fallback,
      reportHash: null,
    },
  };

  report.meta.reportHash = hashOf({ ...report, portfolioHash });
  return reportSchema.parse(report);
}
