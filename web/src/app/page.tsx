import { cookies } from "next/headers";
import PulseLanding from "@/components/landing/PulseLanding";
import { localeSchema } from "@/lib/report/schema";

export const dynamic = "force-dynamic";

export default async function Home() {
  const cookieStore = await cookies();
  const locale = localeSchema
    .catch("en")
    .parse(cookieStore.get("pulse_lang")?.value);

  return <PulseLanding locale={locale} />;
}
