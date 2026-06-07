import { NextResponse } from "next/server";

import { analyzePretradeInput } from "@/lib/firewall/analyze";
import { pretradeRequestSchema } from "@/lib/firewall/schema";
import { localeSchema, type Locale } from "@/lib/report/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function caution(input: string, locale: Locale) {
  return analyzePretradeInput(input, locale);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(await caution("", "en"));
  }

  const requestedLocale =
    typeof body === "object" && body !== null && "locale" in body
      ? localeSchema.catch("en").parse((body as { locale?: unknown }).locale)
      : "en";

  const parsed = pretradeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(await caution("", requestedLocale));
  }

  try {
    return NextResponse.json(
      await analyzePretradeInput(parsed.data.input, parsed.data.locale),
    );
  } catch {
    return NextResponse.json(await caution(parsed.data.input, parsed.data.locale));
  }
}
