import {
  aiReportSchema,
  type AiReport,
  type Locale,
  type Portfolio,
  type Score,
} from "@/lib/report/schema";
import {
  createPulseAiClient,
  getNarrativeModel,
  type AiGatewayOverride,
} from "@/lib/ai/client";
import { buildFallbackNarrative } from "@/lib/ai/fallback";
import { buildNarrativePrompt } from "@/lib/ai/prompt";

export type NarrativeResult = {
  report: AiReport;
  model: string | null;
  fallback: boolean;
};

const REQUEST_TIMEOUT_MS = 45_000;
const CORRECTIVE_INSTRUCTION =
  "The previous response was not valid AiReport JSON. Return exactly one parseable JSON object matching the requested schema. Do not add markdown or extra keys.";

class InvalidAiReportError extends Error {
  constructor(cause: unknown) {
    super("AI narrative response did not match AiReport schema");
    this.cause = cause;
  }
}

function fallback(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
): NarrativeResult {
  return {
    report: buildFallbackNarrative(portfolio, score, locale),
    model: null,
    fallback: true,
  };
}

function parseReport(content: string | null | undefined): AiReport {
  try {
    if (!content) throw new Error("AI narrative response was empty");
    return aiReportSchema.parse(JSON.parse(content));
  } catch (error) {
    throw new InvalidAiReportError(error);
  }
}

function objectField(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value == null) return undefined;
  return (value as Record<string, unknown>)[key];
}

function completionContent(completion: unknown): string | null {
  const value = typeof completion === "string" ? JSON.parse(completion) : completion;
  const choices = objectField(value, "choices");
  if (!Array.isArray(choices)) return null;

  const message = objectField(choices[0], "message");
  const content = objectField(message, "content");
  return typeof content === "string" ? content : null;
}

async function requestReport(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
  gateway?: AiGatewayOverride,
  correctiveInstruction?: string,
): Promise<{ report: AiReport; model: string }> {
  const client = createPulseAiClient(gateway);
  if (!client) throw new Error("Pulse AI gateway is not configured");

  const model = getNarrativeModel(gateway?.model);
  const prompt = buildNarrativePrompt(
    portfolio,
    score,
    locale,
    correctiveInstruction,
  );
  const completion = await client.chat.completions.create(
    {
      model,
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_completion_tokens: 1_800,
    },
    { timeout: REQUEST_TIMEOUT_MS },
  );

  return {
    report: parseReport(completionContent(completion)),
    model,
  };
}

export async function generateNarrative(
  portfolio: Portfolio,
  score: Score,
  locale: Locale = "en",
  gateway?: AiGatewayOverride,
): Promise<NarrativeResult> {
  try {
    const first = await requestReport(portfolio, score, locale, gateway);
    return { report: first.report, model: first.model, fallback: false };
  } catch (error) {
    if (!(error instanceof InvalidAiReportError)) {
      return fallback(portfolio, score, locale);
    }

    try {
      const retry = await requestReport(
        portfolio,
        score,
        locale,
        gateway,
        CORRECTIVE_INSTRUCTION,
      );
      return { report: retry.report, model: retry.model, fallback: false };
    } catch {
      return fallback(portfolio, score, locale);
    }
  }
}
