/**
 * POST /api/scan  { address }  -> full live Report JSON.
 *
 * Reads real Mantle on-chain data, scores it deterministically, generates the
 * AI narrative (with fallback), caches in Redis (best-effort). Empty wallets
 * return a valid empty report; bad input returns 400. Never leaks secrets.
 */
import { NextResponse } from "next/server";

import { buildReport } from "@/lib/report/build";
import { getCachedReport, setCachedReport } from "@/lib/report/cache";
import { scanRequestSchema } from "@/lib/report/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const parsed = scanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid address", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { address, locale } = parsed.data;

  try {
    const cached = await getCachedReport(address, locale);
    if (cached) {
      return NextResponse.json(cached, {
        headers: { "x-pulse-cache": "hit" },
      });
    }

    const report = await buildReport(address, locale);
    await setCachedReport(address, locale, report);

    return NextResponse.json(report, {
      headers: { "x-pulse-cache": "miss" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "scan failed";
    return NextResponse.json(
      { error: "scan failed", message },
      { status: 502 },
    );
  }
}
