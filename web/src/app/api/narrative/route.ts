import { NextResponse } from "next/server";

import { generateReportNarrative } from "@/lib/report/build";
import { narrativeRequestSchema } from "@/lib/report/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const parsed = narrativeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { address, locale } = parsed.data;

  try {
    const outcome = await generateReportNarrative(address, locale);
    return NextResponse.json(outcome);
  } catch (error) {
    const message = error instanceof Error ? error.message : "narrative failed";
    return NextResponse.json(
      { error: "narrative failed", message },
      { status: 502 },
    );
  }
}
