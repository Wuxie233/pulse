"use client";

import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";

import { SiteHeader } from "@/components/common/SiteHeader";
import { LocaleProvider, useLocale } from "@/components/i18n/LocaleProvider";
import { AgentIdentityBadge } from "@/components/report/AgentIdentityBadge";
import type { AgentIdentityConfig } from "@/lib/chain/agentIdentityTypes";
import type { MessageKey } from "@/lib/i18n/messages";
import type { Locale } from "@/lib/report/schema";
import type { ReportByTxHashResult } from "@/lib/chain/healthReport";

type VerifyPageProps = {
  agentIdentity: AgentIdentityConfig | null;
  initialLocale: Locale;
  proof: ReportByTxHashResult;
};

type VerifyStatus = ReportByTxHashResult["status"];

const statusCopy = {
  verified: {
    title: "verify.status.verified",
    body: "verify.status.verifiedBody",
  },
  not_found: {
    title: "verify.status.notFound",
    body: "verify.status.notFoundBody",
  },
  unconfigured: {
    title: "verify.status.unconfigured",
    body: "verify.status.unconfiguredBody",
  },
  error: {
    title: "verify.status.error",
    body: "verify.status.errorBody",
  },
} satisfies Record<VerifyStatus, { title: MessageKey; body: MessageKey }>;

function truncateMiddle(value: string, start = 10, end = 8) {
  if (value.length <= start + end) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

function explorerHref(explorer: string | null, txHash: string) {
  if (!explorer) return null;
  if (explorer.includes("{txHash}")) return explorer.replace("{txHash}", txHash);
  return `${explorer.replace(/\/$/, "")}/${txHash}`;
}

function formatTimestamp(locale: Locale, timestamp: number) {
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(timestamp));
}

function chainLabel(chainId: number) {
  if (chainId === 5000) return "Mantle Mainnet";
  if (chainId === 5003) return "Mantle Sepolia";
  return `Pulse Proof Chain ${chainId}`;
}

function hashChunks(txHash: string) {
  const clean = txHash.replace(/^0x/, "");
  const chunks = clean.match(/.{1,8}/g) ?? [];
  return chunks.slice(0, 8);
}

export default function VerifyPage({ agentIdentity, initialLocale, proof }: VerifyPageProps) {
  return (
    <LocaleProvider initialLocale={initialLocale}>
      <VerifyContent agentIdentity={agentIdentity} proof={proof} />
    </LocaleProvider>
  );
}

function VerifyContent({
  agentIdentity,
  proof,
}: {
  agentIdentity: AgentIdentityConfig | null;
  proof: ReportByTxHashResult;
}) {
  const rootRef = useRef<HTMLElement | null>(null);
  const { locale, t } = useLocale();
  const verified = proof.status === "verified" && Boolean(proof.report);
  const stampLabel = verified ? t("verify.stamp.verified") : t("verify.stamp.invalid");
  const explorer = explorerHref(proof.explorer, proof.txHash);
  const status = statusCopy[proof.status];
  const chunks = useMemo(() => hashChunks(proof.txHash), [proof.txHash]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (reduceMotion) {
        gsap.set(".verify-material, .verify-stamp", {
          opacity: 1,
          clearProps: "transform",
        });
        gsap.to(".verify-reduced-fade", {
          opacity: 1,
          duration: 0.2,
          ease: "none",
          stagger: 0.04,
        });
        return;
      }

      gsap.set(".verify-material", {
        autoAlpha: 0,
        y: 24,
        rotate: () => gsap.utils.random(-5, 5),
      });
      gsap.set(".verify-stamp", {
        autoAlpha: 0,
        scale: 1.38,
        rotate: verified ? -10 : 8,
      });

      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .to(".verify-material", {
          autoAlpha: 1,
          y: 0,
          rotate: 0,
          duration: 0.72,
          stagger: 0.055,
        })
        .to(
          ".verify-material",
          {
            autoAlpha: 0.18,
            scale: 0.78,
            y: -18,
            duration: 0.42,
            stagger: { each: 0.025, from: "edges" },
          },
          "+=0.05",
        )
        .to(
          ".verify-stamp",
          {
            autoAlpha: 1,
            scale: 1,
            rotate: verified ? -7 : 6,
            duration: 0.58,
            ease: "power3.out",
          },
          "-=0.18",
        )
        .fromTo(
          ".verify-stamp-line",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.4, stagger: 0.06 },
          "-=0.22",
        )
        .fromTo(
          ".verify-reduced-fade",
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.62, stagger: 0.08 },
          "-=0.34",
        );
    }, root);

    return () => ctx.revert();
  }, [verified]);

  return (
    <main ref={rootRef} className="min-h-dvh overflow-hidden bg-white font-sans text-ink">
      <section className="relative bg-white px-5 py-6 sm:px-12 lg:px-20 2xl:px-32">
        <div className="absolute left-0 top-28 h-72 w-72 rounded-full bg-ember-soft blur-3xl" />
        <div className="absolute bottom-16 right-0 h-72 w-72 rounded-full bg-bone blur-3xl" />

        <SiteHeader />

        <div className="relative z-10 mx-auto grid min-h-[calc(100dvh-96px)] max-w-7xl items-center gap-12 py-16 lg:grid-cols-[minmax(0,0.96fr)_minmax(320px,1.04fr)] lg:py-20">
          <div>
            <p className="verify-reduced-fade inline-flex rounded-full border border-hairline bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-slate opacity-0">
              {t("verify.hero.eyebrow")}
            </p>
            <h1 className="verify-reduced-fade mt-8 max-w-5xl font-serif text-[clamp(54px,8vw,118px)] leading-[0.9] tracking-[-0.02em] text-ink opacity-0">
              {t("verify.hero.title")}
            </h1>
            <p className="verify-reduced-fade mt-8 max-w-2xl text-lg leading-[1.5] text-char opacity-0 sm:text-xl">
              {t("verify.hero.body")}
            </p>
            <div className="verify-reduced-fade mt-10 max-w-2xl rounded-hero border border-hairline bg-bone p-5 opacity-0">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
                {t("verify.hero.hashLabel")}
              </p>
              <p className="mt-3 break-words font-mono text-sm leading-[1.6] text-ink [overflow-wrap:anywhere] tabular">
                {proof.txHash}
              </p>
            </div>
          </div>

          <HeroStamp chunks={chunks} stampLabel={stampLabel} verified={verified} />
        </div>
      </section>

      <section className="bg-bone px-5 py-16 sm:px-12 lg:px-20 lg:py-24 2xl:px-32">
        <div className="verify-reduced-fade mx-auto grid max-w-7xl gap-8 opacity-0 lg:grid-cols-[0.88fr_1.12fr]">
          <StatusPanel proof={proof} statusTitle={t(status.title)} statusBody={t(status.body)} />
          <RecordPanel agentIdentity={agentIdentity} explorer={explorer} proof={proof} />
        </div>
      </section>

      {proof.report ? (
        <section className="bg-white px-5 py-16 sm:px-12 lg:px-20 lg:py-24 2xl:px-32">
          <div className="verify-reduced-fade mx-auto max-w-7xl opacity-0">
            <AnchorPanel proof={proof} timestamp={formatTimestamp(locale, proof.report.timestamp)} />
          </div>
        </section>
      ) : null}
    </main>
  );
}

function HeroStamp({
  chunks,
  stampLabel,
  verified,
}: {
  chunks: string[];
  stampLabel: string;
  verified: boolean;
}) {
  return (
    <aside className="relative min-h-[30rem] rounded-hero border border-hairline bg-bone p-6 shadow-[0_28px_90px_rgba(10,10,10,0.08)] sm:p-8 lg:p-10">
      <div className="absolute inset-6 rounded-hero border border-hairline bg-white" />
      <div className="relative z-10 grid h-full content-center gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {chunks.map((chunk, index) => (
            <span
              key={`${chunk}-${index}`}
              className="verify-material rounded-card border border-hairline bg-bone px-3 py-4 text-center font-mono text-xs uppercase tracking-[0.12em] text-slate opacity-0 tabular"
            >
              {chunk}
            </span>
          ))}
        </div>

        <div className="verify-stamp absolute left-1/2 top-1/2 flex aspect-square w-[min(72vw,25rem)] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[10px] border-ember bg-white/90 p-8 text-ember opacity-0 shadow-[0_18px_52px_rgba(255,92,40,0.18)]">
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full border-2 border-ember text-center">
            <span className="verify-stamp-line h-px w-3/4 origin-center bg-ember" />
            <span className="mt-5 font-serif text-[clamp(42px,8vw,76px)] uppercase leading-none tracking-[-0.02em]">
              {stampLabel}
            </span>
            <span className="mt-4 font-mono text-xs uppercase tracking-[0.2em] tabular">
              {verified ? "ReportPublished" : "No event"}
            </span>
            <span className="verify-stamp-line mt-5 h-px w-3/4 origin-center bg-ember" />
          </div>
        </div>
      </div>
    </aside>
  );
}

function StatusPanel({
  proof,
  statusBody,
  statusTitle,
}: {
  proof: ReportByTxHashResult;
  statusBody: string;
  statusTitle: string;
}) {
  const { t } = useLocale();
  const verified = proof.status === "verified" && Boolean(proof.report);

  return (
    <article className="rounded-hero border border-hairline bg-white p-6 sm:p-8 lg:p-10" role="status" aria-live="polite">
      <span className={`inline-flex rounded-full px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] ${verified ? "bg-ember text-white" : "bg-ember-soft text-ink"}`}>
        {statusTitle}
      </span>
      <h2 className="mt-6 font-serif text-[clamp(40px,5vw,76px)] leading-[0.96] tracking-[-0.02em] text-ink">
        {verified ? t("verify.status.headlineVerified") : t("verify.status.headlineInvalid")}
      </h2>
      <p className="mt-5 max-w-2xl text-lg leading-[1.5] text-char">
        {statusBody}
      </p>
      {proof.error ? (
        <p className="mt-6 break-words rounded-card border border-hairline bg-bone p-4 font-mono text-xs uppercase tracking-[0.12em] text-crimson [overflow-wrap:anywhere]">
          {proof.error}
        </p>
      ) : null}
    </article>
  );
}

function RecordPanel({
  agentIdentity,
  explorer,
  proof,
}: {
  agentIdentity: AgentIdentityConfig | null;
  explorer: string | null;
  proof: ReportByTxHashResult;
}) {
  const { locale, t } = useLocale();
  const report = proof.report;
  const timestamp = report ? formatTimestamp(locale, report.timestamp) : null;
  const rows = [
    { label: t("verify.record.wallet"), value: report ? truncateMiddle(report.wallet, 6, 4) : null, full: report?.wallet },
    { label: t("verify.record.score"), value: report ? String(Math.round(report.score)) : null },
    { label: t("verify.record.reportHash"), value: report ? truncateMiddle(report.reportHash, 10, 8) : null, full: report?.reportHash },
    { label: t("verify.record.portfolioHash"), value: report ? truncateMiddle(report.portfolioHash, 10, 8) : null, full: report?.portfolioHash },
    { label: t("verify.record.timestamp"), value: timestamp },
    { label: t("verify.record.agent"), value: report ? truncateMiddle(report.agent, 6, 4) : null, full: report?.agent },
    { label: t("verify.record.txHash"), value: truncateMiddle(proof.txHash, 10, 8), full: proof.txHash },
    { label: t("verify.record.contract"), value: proof.contractAddress ? truncateMiddle(proof.contractAddress, 6, 4) : null, full: proof.contractAddress ?? undefined },
    { label: t("verify.record.network"), value: chainLabel(proof.chainId) },
  ];

  return (
    <article className="rounded-hero border border-hairline bg-white p-6 sm:p-8 lg:p-10">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
        {t("verify.record.eyebrow")}
      </p>
      <h2 className="mt-4 font-serif text-[clamp(34px,4vw,58px)] leading-[1] tracking-[-0.02em] text-ink">
        {t("verify.record.title")}
      </h2>
      <p className="mt-5 text-base leading-[1.5] text-char">
        {t("verify.record.body")}
      </p>
      <AgentIdentityBadge agentIdentity={agentIdentity} className="mt-8" />

      <dl className="mt-8 min-w-0 space-y-3">
        {rows.map((row) => (
          <div key={row.label} className="grid min-w-0 gap-2 border-t border-hairline pt-3 sm:grid-cols-[0.36fr_minmax(0,0.64fr)] sm:items-center">
            <dt className="font-mono text-xs uppercase tracking-[0.13em] text-slate">
              {row.label}
            </dt>
            <dd className="min-w-0 break-words font-mono text-sm text-ink [overflow-wrap:anywhere] tabular" title={row.full ?? row.value ?? undefined}>
              {row.value ?? t("verify.record.unavailable")}
            </dd>
          </div>
        ))}
      </dl>

      {explorer ? (
        <a
          href={explorer}
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex min-h-12 items-center rounded-card border border-hairline bg-white px-5 font-mono text-xs uppercase tracking-[0.14em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          {t("verify.record.openExplorer")}
        </a>
      ) : null}
    </article>
  );
}

function AnchorPanel({
  proof,
  timestamp,
}: {
  proof: ReportByTxHashResult;
  timestamp: string;
}) {
  const { t } = useLocale();
  const report = proof.report;
  const latest = proof.latestReport;
  const matchesLatest = Boolean(
    report && latest && report.reportHash.toLowerCase() === latest.reportHash.toLowerCase(),
  );
  const title = matchesLatest
    ? t("verify.anchor.match")
    : latest
      ? t("verify.anchor.snapshot", { timestamp })
      : t("verify.anchor.unavailable");
  const body = matchesLatest
    ? t("verify.anchor.matchBody")
    : latest
      ? t("verify.anchor.snapshotBody")
      : t("verify.anchor.unavailableBody");

  return (
    <article className="grid overflow-hidden rounded-hero border border-hairline bg-bone lg:grid-cols-[0.92fr_1.08fr]">
      <div className="bg-ember p-8 text-white sm:p-10 lg:p-12">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/70">
          {t("verify.anchor.eyebrow")}
        </p>
        <h2 className="mt-5 font-serif text-[clamp(42px,6vw,84px)] leading-[0.95] tracking-[-0.02em]">
          {title}
        </h2>
      </div>
      <div className="p-8 sm:p-10 lg:p-12">
        <p className="max-w-2xl text-lg leading-[1.5] text-char">
          {body}
        </p>
        {latest ? (
          <dl className="mt-8 grid gap-3 sm:grid-cols-2">
            <div className="rounded-card border border-hairline bg-white p-4">
              <dt className="font-mono text-xs uppercase tracking-[0.14em] text-slate">
                {t("verify.record.reportHash")}
              </dt>
              <dd className="mt-3 break-words font-mono text-sm text-ink [overflow-wrap:anywhere] tabular">
                {truncateMiddle(latest.reportHash, 10, 8)}
              </dd>
            </div>
            <div className="rounded-card border border-hairline bg-white p-4">
              <dt className="font-mono text-xs uppercase tracking-[0.14em] text-slate">
                {t("verify.record.timestamp")}
              </dt>
              <dd className="mt-3 font-mono text-sm text-ink tabular">
                {timestamp}
              </dd>
            </div>
          </dl>
        ) : null}
      </div>
    </article>
  );
}
