import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import ShareActions from "@/components/share/ShareActions";
import { bandLabels, messages, type MessageKey } from "@/lib/i18n/messages";
import { color } from "@/lib/design/tokens";
import { localeSchema, type HealthBand, type Locale } from "@/lib/report/schema";
import {
  cardImagePath,
  resolveShareReport,
  safeDecodeAddress,
  sharePath,
  SITE_URL,
  truncateAddress,
} from "./card-data";

export const dynamic = "force-dynamic";

type SharePageProps = {
  params: Promise<{ address: string }>;
};

const bandTone: Record<HealthBand, string> = {
  Healthy: "bg-forest text-white",
  Watch: "bg-amber text-ink",
  Strained: "bg-ember text-white",
  Critical: "bg-crimson text-white",
};

function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).toString();
}

function t(locale: Locale, key: MessageKey, params: Record<string, string | number> = {}) {
  return Object.entries(params).reduce(
    (value, [name, replacement]) => value.replaceAll(`{${name}}`, String(replacement)),
    messages[locale][key] ?? messages.en[key],
  );
}

function formatUsd(locale: Locale, value: number) {
  return new Intl.NumberFormat(locale === "zh" ? "zh-CN" : "en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function HeartbeatLine() {
  return (
    <svg
      className="h-14 w-full max-w-xl text-ember"
      viewBox="0 0 520 64"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M4 33H154L175 33L194 10L215 56L237 15L257 47L279 33H516"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export async function generateMetadata({ params }: SharePageProps): Promise<Metadata> {
  const { address } = await params;
  const decodedAddress = safeDecodeAddress(address);
  const report = await resolveShareReport(decodedAddress);
  const imageUrl = absoluteUrl(cardImagePath(report.address));
  const shareUrl = absoluteUrl(sharePath(report.address));
  const title = `Pulse ${report.score.band} health card — ${truncateAddress(report.address)}`;
  const description = `Pulse score ${Math.round(report.score.overall)} for ${truncateAddress(report.address)}.`;

  return {
    title,
    description,
    alternates: { canonical: shareUrl },
    openGraph: {
      title,
      description,
      url: shareUrl,
      siteName: "Pulse",
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1080,
          height: 1350,
          alt: "Pulse wallet health card",
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function Page({ params }: SharePageProps) {
  const { address } = await params;
  const cookieStore = await cookies();
  const locale = localeSchema
    .catch("en")
    .parse(cookieStore.get("pulse_lang")?.value);
  const report = await resolveShareReport(safeDecodeAddress(address));
  const imagePath = cardImagePath(report.address);
  const imageUrl = absoluteUrl(imagePath);
  const pageUrl = absoluteUrl(sharePath(report.address));
  const score = Math.round(report.score.overall);
  const bandLabel = bandLabels[locale][report.score.band];
  const stats = [
    {
      label: t(locale, "share.stats.total"),
      value: formatUsd(locale, report.portfolio.totalUsd),
    },
    {
      label: t(locale, "share.stats.assets"),
      value: report.portfolio.assets.length,
    },
    {
      label: t(locale, "share.stats.protocols"),
      value: report.portfolio.protocolCount,
    },
  ];

  return (
    <main className="min-h-dvh overflow-hidden bg-white font-sans text-ink">
      <section className="relative px-5 py-6 sm:px-12 lg:px-20 2xl:px-32">
        <div className="absolute left-0 top-0 h-56 w-56 rounded-full bg-ember-soft blur-3xl" />
        <div className="absolute bottom-20 right-0 h-72 w-72 rounded-full bg-paper blur-3xl" />

        <header className="relative z-10 flex items-center justify-between border-b border-hairline pb-5">
          <Link
            href="/"
            className="font-serif text-2xl uppercase tracking-[-0.02em] text-ink outline-none transition-colors hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
          >
            Pulse
          </Link>
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate">
            {t(locale, "share.header")}
          </span>
        </header>

        <div className="relative z-10 mx-auto grid max-w-7xl gap-12 py-14 lg:grid-cols-[0.88fr_1.12fr] lg:items-center lg:py-20">
          <div>
            <p className="inline-flex rounded-full border border-hairline bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t(locale, "share.eyebrow")}
            </p>
            <h1 className="mt-8 max-w-4xl font-serif text-[clamp(56px,8vw,120px)] leading-[0.9] tracking-[-0.02em] text-ink">
              {t(locale, "share.title")}
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-[1.5] text-char sm:text-xl">
              {t(locale, "share.body", {
                score,
                band: bandLabel,
                address: truncateAddress(report.address),
              })}
            </p>

            <div className="mt-9">
              <HeartbeatLine />
            </div>

            <div className="mt-10 flex flex-wrap gap-3">
              <span className={`rounded-full px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] ${bandTone[report.score.band]}`}>
                {bandLabel}
              </span>
              <span className="rounded-full border border-hairline bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-slate tabular">
                {truncateAddress(report.address)}
              </span>
            </div>

            <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-card border border-hairline bg-bone p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate">
                    {stat.label}
                  </p>
                  <p className="mt-3 font-mono text-xl leading-none text-ink tabular">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-10">
              <ShareActions
                imageUrl={imagePath}
                shareUrl={pageUrl}
                fileName={`pulse-${report.address.slice(0, 10).toLowerCase()}-health-card.png`}
                downloadLabel={t(locale, "share.download")}
                downloadingLabel={t(locale, "share.downloading")}
                copyLabel={t(locale, "share.copy")}
                copiedLabel={t(locale, "share.copied")}
              />
            </div>

            <Link
              href="/"
              className="mt-5 inline-flex min-h-12 items-center rounded-card border border-hairline bg-white px-5 font-mono text-xs uppercase tracking-[0.14em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              {t(locale, "share.scanMine")}
            </Link>
          </div>

          <div className="rounded-[32px] border border-hairline bg-white p-4 shadow-[0_28px_90px_rgba(10,10,10,0.08)]">
            <div className="relative overflow-hidden rounded-hero bg-bone p-3">
              <div
                className="absolute bottom-0 right-0 h-24 w-24"
                style={{ backgroundColor: color[report.score.band === "Healthy" ? "forest" : report.score.band === "Watch" ? "amber" : report.score.band === "Strained" ? "ember" : "crimson"] }}
              />
              <img
                src={imagePath}
                width="1080"
                height="1350"
                alt={t(locale, "share.cardAlt", { address: truncateAddress(report.address) })}
                className="relative z-10 aspect-[4/5] w-full rounded-card border border-hairline bg-white object-cover"
              />
            </div>
            <p className="mt-4 px-2 font-mono text-xs uppercase tracking-[0.14em] text-slate">
              {t(locale, "share.caption")}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
