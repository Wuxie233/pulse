"use client";

import {
  aiReportSchema,
  type AiReport,
  type Locale,
  type Report,
} from "@/lib/report/schema";
import { buildNarrativePrompt, buildSummaryPrompt } from "@/lib/ai/prompt";
import type { AiSettings } from "@/lib/settings/aiSettings";

const DEFAULT_MODEL = "gpt-5.5";

export class CustomGatewayBlockedError extends Error {
  constructor() {
    super("Your gateway blocked the browser request (CORS).");
    this.name = "CustomGatewayBlockedError";
  }
}

export type CustomGatewayResult = {
  ai: AiReport;
  aiModel: string | null;
  aiFallback: boolean;
};

type Callbacks = { onSummaryToken?: (text: string) => void };
type Message = { role: "system" | "user"; content: string };

function chatUrl(baseURL: string): string {
  const trimmed = baseURL.trim().replace(/\/+$/, "");
  return /\/chat\/completions$/.test(trimmed)
    ? trimmed
    : `${trimmed}/chat/completions`;
}

async function streamSummaryDirect(
  baseURL: string,
  apiKey: string,
  model: string,
  messages: Message[],
  onToken?: (text: string) => void,
): Promise<string> {
  const res = await fetch(chatUrl(baseURL), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      temperature: 0.3,
      max_completion_tokens: 600,
    }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`gateway summary failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let summary = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (data.length === 0 || data === "[DONE]") continue;
      try {
        const json = JSON.parse(data) as {
          choices?: { delta?: { content?: string } }[];
        };
        const piece = json.choices?.[0]?.delta?.content;
        if (typeof piece === "string" && piece.length > 0) {
          summary += piece;
          onToken?.(piece);
        }
      } catch {
        continue;
      }
    }
  }
  return summary;
}

async function structuredDirect(
  baseURL: string,
  apiKey: string,
  model: string,
  messages: Message[],
): Promise<AiReport> {
  const res = await fetch(chatUrl(baseURL), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_completion_tokens: 1_800,
    }),
  });
  if (!res.ok) {
    throw new Error(`gateway report failed: ${res.status}`);
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("gateway report empty");
  }
  return aiReportSchema.parse(JSON.parse(content));
}

async function relayThroughServer(
  address: string,
  locale: Locale,
  gateway: { baseURL: string; apiKey: string; model: string },
  callbacks?: Callbacks,
): Promise<CustomGatewayResult> {
  const res = await fetch("/api/narrative/stream", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ address, locale, gateway }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`relay failed: ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: CustomGatewayResult | null = null;
  let errorMessage: string | null = null;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const lines = block.split("\n");
      const event = lines
        .find((l) => l.startsWith("event:"))
        ?.slice(6)
        .trim();
      const dataLine = lines
        .find((l) => l.startsWith("data:"))
        ?.slice(5)
        .trim();
      if (!event || !dataLine) continue;
      let data: unknown;
      try {
        data = JSON.parse(dataLine);
      } catch {
        continue;
      }
      if (event === "chunk") {
        const text = (data as { text?: string }).text;
        if (typeof text === "string") callbacks?.onSummaryToken?.(text);
      } else if (event === "done") {
        const d = data as {
          ai: AiReport;
          aiModel: string | null;
          aiFallback: boolean;
        };
        result = { ai: d.ai, aiModel: d.aiModel, aiFallback: d.aiFallback };
      } else if (event === "error") {
        errorMessage = (data as { message?: string }).message ?? "relay error";
      }
    }
  }

  if (result) return result;
  throw new Error(errorMessage ?? "relay produced no result");
}

export async function generateNarrativeViaCustomGateway(
  report: Report,
  locale: Locale,
  settings: AiSettings,
  callbacks?: Callbacks,
): Promise<CustomGatewayResult> {
  const baseURL = settings.baseURL.trim();
  const apiKey = settings.apiKey.trim();
  const model = settings.model.trim() || DEFAULT_MODEL;

  const summaryPrompt = buildSummaryPrompt(report.portfolio, report.score, locale);
  const narrativePrompt = buildNarrativePrompt(
    report.portfolio,
    report.score,
    locale,
  );

  try {
    const summary = await streamSummaryDirect(
      baseURL,
      apiKey,
      model,
      [
        { role: "system", content: summaryPrompt.system },
        { role: "user", content: summaryPrompt.user },
      ],
      callbacks?.onSummaryToken,
    );
    const structured = await structuredDirect(baseURL, apiKey, model, [
      { role: "system", content: narrativePrompt.system },
      { role: "user", content: narrativePrompt.user },
    ]);
    const ai =
      summary.trim().length > 0
        ? { ...structured, summary: summary.trim() }
        : structured;
    return { ai, aiModel: model, aiFallback: false };
  } catch {
    if (!settings.allowServerFallback) {
      throw new CustomGatewayBlockedError();
    }
    return relayThroughServer(
      report.address,
      locale,
      { baseURL, apiKey, model },
      callbacks,
    );
  }
}
