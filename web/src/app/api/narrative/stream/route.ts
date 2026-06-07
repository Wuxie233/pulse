import { generateReportNarrative } from "@/lib/report/build";
import { getPortfolio } from "@/lib/data/portfolio";
import { scorePortfolio } from "@/lib/scoring/score";
import { streamSummary } from "@/lib/ai/stream";
import { narrativeRequestSchema } from "@/lib/report/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid JSON body" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const parsed = narrativeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: "invalid request" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const { address, locale, gateway } = parsed.data;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(sse(event, data)));

      try {
        const portfolio = await getPortfolio(address);
        const score = scorePortfolio(portfolio);

        send("meta", { overall: score.overall, band: score.band });

        let streamedSummary = "";
        try {
          for await (const piece of streamSummary(portfolio, score, locale, gateway)) {
            streamedSummary += piece;
            send("chunk", { text: piece });
          }
        } catch {
          // streaming summary failed; the structured pass below still runs and
          // the client falls back to the full report's own summary.
        }

        const outcome = await generateReportNarrative(address, locale, gateway);
        const ai =
          streamedSummary.trim().length > 0
            ? { ...outcome.ai, summary: streamedSummary.trim() }
            : outcome.ai;

        send("done", {
          ai,
          aiModel: outcome.aiModel,
          aiFallback: outcome.aiFallback,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "narrative failed";
        send("error", { message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
