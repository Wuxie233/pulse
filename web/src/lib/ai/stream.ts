import "server-only";
import {
  createPulseAiClient,
  getNarrativeModel,
  type AiGatewayOverride,
} from "@/lib/ai/client";
import { buildSummaryPrompt } from "@/lib/ai/prompt";
import { type Locale, type Portfolio, type Score } from "@/lib/report/schema";

const STREAM_TIMEOUT_MS = 60_000;

export async function* streamSummary(
  portfolio: Portfolio,
  score: Score,
  locale: Locale,
  gateway?: AiGatewayOverride,
): AsyncGenerator<string, void, unknown> {
  const client = createPulseAiClient(gateway);
  if (!client) throw new Error("Pulse AI gateway is not configured");

  const model = getNarrativeModel(gateway?.model);
  const prompt = buildSummaryPrompt(portfolio, score, locale);

  const stream = await client.chat.completions.create(
    {
      model,
      stream: true,
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
      temperature: 0.3,
      max_completion_tokens: 600,
    },
    { timeout: STREAM_TIMEOUT_MS },
  );

  for await (const chunk of stream) {
    const piece = chunk.choices?.[0]?.delta?.content;
    if (typeof piece === "string" && piece.length > 0) {
      yield piece;
    }
  }
}
