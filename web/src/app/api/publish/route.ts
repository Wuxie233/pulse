import { NextResponse } from "next/server";

import { buildBaseReport } from "@/lib/report/build";
import { getDemoReport, DEMO_WALLETS } from "@/lib/report/registry";
import { publishReport, readLatestReport } from "@/lib/chain/healthReport";
import { hashOf } from "@/lib/report/hash";
import { addressSchema } from "@/lib/report/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isDemo(address: string): boolean {
  const key = address.toLowerCase();
  return DEMO_WALLETS.some((w) => w.address.toLowerCase() === key);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const parsed = addressSchema.safeParse(
    (body as { address?: string })?.address,
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid address" }, { status: 400 });
  }
  const address = parsed.data;

  try {
    const report = isDemo(address)
      ? getDemoReport(address)
      : await buildBaseReport(address);

    const portfolioHash = hashOf(report.portfolio);
    const reportHash =
      report.meta.reportHash ??
      hashOf({
        address: report.address,
        chainId: report.chainId,
        score: report.score,
        portfolio: report.portfolio,
        portfolioHash,
      });

    const result = await publishReport({
      wallet: address,
      score: report.score.overall,
      reportHash,
      portfolioHash,
    });

    return NextResponse.json({ proof: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "publish failed";
    return NextResponse.json(
      { error: "publish failed", message },
      { status: 502 },
    );
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = addressSchema.safeParse(url.searchParams.get("address"));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid address" }, { status: 400 });
  }

  const onchain = await readLatestReport(parsed.data);
  return NextResponse.json({ onchain });
}
