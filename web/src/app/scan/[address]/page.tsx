import { cookies } from "next/headers";
import ReportPage from "@/components/report/ReportPage";
import { getAgentIdentityConfig } from "@/lib/chain/agentIdentity";
import { buildBaseReport } from "@/lib/report/build";
import { getCachedBaseReport, setCachedBaseReport } from "@/lib/report/cache";
import { DEMO_WALLETS, getDemoReport } from "@/lib/report/registry";
import {
  addressSchema,
  localeSchema,
  type Report,
} from "@/lib/report/schema";

export const dynamic = "force-dynamic";

function safeDecodeAddress(address: string) {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
}

function isDemoWallet(address: string): boolean {
  const key = address.toLowerCase();
  return DEMO_WALLETS.some((w) => w.address.toLowerCase() === key);
}

async function resolveReport(address: string): Promise<Report> {
  if (isDemoWallet(address)) return getDemoReport(address);

  const valid = addressSchema.safeParse(address);
  if (!valid.success) return getDemoReport(address);

  try {
    const cached = await getCachedBaseReport(valid.data);
    if (cached) return cached;
    const report = await buildBaseReport(valid.data);
    await setCachedBaseReport(valid.data, report);
    return report;
  } catch {
    return getDemoReport(address);
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;
  const cookieStore = await cookies();
  const locale = localeSchema
    .catch("en")
    .parse(cookieStore.get("pulse_lang")?.value);
  const report = await resolveReport(safeDecodeAddress(address));
  const agentIdentity = getAgentIdentityConfig();

  return <ReportPage agentIdentity={agentIdentity} report={report} locale={locale} />;
}
