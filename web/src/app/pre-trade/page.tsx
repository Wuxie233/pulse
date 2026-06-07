import { cookies } from "next/headers";

import PreTradePage from "@/components/pretrade/PreTradePage";
import { localeSchema } from "@/lib/report/schema";

export const dynamic = "force-dynamic";

export default async function Page() {
  const cookieStore = await cookies();
  const locale = localeSchema
    .catch("en")
    .parse(cookieStore.get("pulse_lang")?.value);

  return <PreTradePage locale={locale} />;
}
