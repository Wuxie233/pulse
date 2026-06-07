import { cookies } from "next/headers";

import VerifyPage from "@/components/verify/VerifyPage";
import { getAgentIdentityConfig } from "@/lib/chain/agentIdentity";
import { readReportByTxHash } from "@/lib/chain/healthReport";
import { localeSchema } from "@/lib/report/schema";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function safeDecodeTxHash(txhash: string) {
  try {
    return decodeURIComponent(txhash);
  } catch {
    return txhash;
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ txhash: string }>;
}) {
  const { txhash } = await params;
  const cookieStore = await cookies();
  const locale = localeSchema
    .catch("en")
    .parse(cookieStore.get("pulse_lang")?.value);
  const proof = await readReportByTxHash(safeDecodeTxHash(txhash));
  const agentIdentity = getAgentIdentityConfig();

  return <VerifyPage agentIdentity={agentIdentity} initialLocale={locale} proof={proof} />;
}
