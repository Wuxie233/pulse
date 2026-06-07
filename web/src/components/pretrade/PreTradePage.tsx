"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";

import { SiteHeader } from "@/components/common/SiteHeader";
import { LocaleProvider, useLocale } from "@/components/i18n/LocaleProvider";
import { firewallResultSchema, type FirewallResult, type FirewallVerdict } from "@/lib/firewall/schema";
import type { MessageKey } from "@/lib/i18n/messages";
import { usePrefersReducedMotion } from "@/lib/motion/usePrefersReducedMotion";
import type { Locale } from "@/lib/report/schema";

gsap.registerPlugin(CustomEase);
CustomEase.create("pulseVerdictFlash", "0.22, 1, 0.36, 1");

type CheckStatus = "idle" | "loading" | "ready" | "error";

const verdictClass: Record<FirewallVerdict, string> = {
  safe: "bg-verde text-white",
  caution: "bg-amber text-ink",
  danger: "bg-crimson text-white",
};

const verdictTextClass: Record<FirewallVerdict, string> = {
  safe: "text-verde",
  caution: "text-amber",
  danger: "text-crimson",
};

const verdictLabelKey: Record<FirewallVerdict, MessageKey> = {
  safe: "pretrade.verdict.safe",
  caution: "pretrade.verdict.caution",
  danger: "pretrade.verdict.danger",
};

const verdictPreviewKey: Record<FirewallVerdict, MessageKey> = {
  safe: "pretrade.preview.safe",
  caution: "pretrade.preview.caution",
  danger: "pretrade.preview.danger",
};

const sampleInputs = [
  {
    key: "pretrade.sample.unlimitedApprove",
    value:
      "0x095ea7b30000000000000000000000001234567890123456789012345678901234567890ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
  },
  {
    key: "pretrade.sample.knownProtocol",
    value: "0xeaEE7EE68874218c3558b40063c42B82D3E7232a",
  },
  {
    key: "pretrade.sample.knownToken",
    value: "0x78c1b0C915c4FAA5FffA6CAbf0219DA63d7f4cb8",
  },
] as const satisfies readonly { key: MessageKey; value: string }[];

function truncateMiddle(value: string, start = 10, end = 8) {
  if (value.length <= start + end) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

export default function PreTradePage({ locale }: { locale: Locale }) {
  return (
    <LocaleProvider initialLocale={locale}>
      <PreTradeContent />
    </LocaleProvider>
  );
}

function PreTradeContent() {
  const rootRef = useRef<HTMLElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const resultRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [input, setInput] = useState("");
  const [result, setResult] = useState<FirewallResult | null>(null);
  const [status, setStatus] = useState<CheckStatus>("idle");
  const { locale, t } = useLocale();

  const verdictLabel = useMemo(() => {
    if (!result) return "";
    return t(verdictLabelKey[result.verdict]);
  }, [result, t]);

  const runCheck = useCallback(
    async (value: string) => {
      setStatus("loading");
      setResult(null);
      try {
        const response = await fetch("/api/pretrade", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: value, locale }),
        });
        const parsed = firewallResultSchema.parse(await response.json());
        setResult(parsed);
        setStatus("ready");
      } catch {
        setStatus("error");
      }
    },
    [locale],
  );

  const handleSubmit = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    void runCheck(input);
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (reduceMotion) {
        gsap.set(".pretrade-reveal", {
          opacity: 1,
          y: 0,
          clipPath: "inset(0% 0% 0% 0%)",
          clearProps: "transform",
        });
        return;
      }

      gsap.set(".pretrade-reveal", {
        clipPath: "inset(100% 0% 0% 0%)",
        yPercent: 28,
      });
      gsap.timeline({ defaults: { duration: 0.9, ease: "power4.out" } }).to(
        ".pretrade-reveal",
        {
          clipPath: "inset(0% 0% 0% 0%)",
          yPercent: 0,
          stagger: 0.08,
        },
      );
    }, root);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!result) return;
    const flash = flashRef.current;
    const panel = resultRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      panel?.scrollIntoView({ block: "start" });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(flash, { autoAlpha: 1, scale: 1 });
      gsap
        .timeline({ defaults: { ease: "power4.out" } })
        .to(flash, { autoAlpha: 0, duration: 1, ease: "pulseVerdictFlash" })
        .fromTo(
          ".pretrade-verdict-char",
          { clipPath: "inset(100% 0% 0% 0%)", yPercent: 64 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            yPercent: 0,
            duration: 0.5,
            ease: "power4.out",
            stagger: 0.045,
          },
          "-=0.14",
        )
        .fromTo(
          ".pretrade-result-explanation",
          { autoAlpha: 0, clipPath: "inset(18% 0% 0% 0%)", y: 18 },
          { autoAlpha: 1, clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 0.72 },
          "-=0.1",
        )
        .fromTo(
          ".pretrade-result-detail",
          { autoAlpha: 0, clipPath: "inset(18% 0% 0% 0%)", y: 18 },
          {
            autoAlpha: 1,
            clipPath: "inset(0% 0% 0% 0%)",
            y: 0,
            duration: 0.62,
            stagger: 0.08,
          },
          "-=0.42",
        );
    });
    panel?.scrollIntoView({ block: "start", behavior: "smooth" });
    return () => ctx.revert();
  }, [result]);

  return (
    <main id="top" ref={rootRef} className="min-h-dvh overflow-hidden bg-white font-sans text-ink">
      <div
        ref={flashRef}
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 opacity-0 ${result ? verdictClass[result.verdict] : "bg-ember"}`}
      />
      <section className="relative bg-white px-5 py-6 sm:px-12 lg:px-20 2xl:px-32">
        <SiteHeader active="pretrade" />

        <div className="mx-auto grid min-h-[calc(100dvh-96px)] max-w-7xl items-center gap-12 py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] lg:py-20">
          <div>
            <p className="pretrade-reveal inline-flex rounded-full border border-hairline bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("pretrade.hero.eyebrow")}
            </p>
            <h1 className="pretrade-reveal mt-8 max-w-5xl font-serif text-[clamp(56px,9vw,132px)] leading-[0.9] tracking-[-0.02em] text-ink">
              {t("pretrade.hero.title")}
            </h1>
            <p className="pretrade-reveal mt-8 max-w-2xl text-lg leading-[1.5] text-char sm:text-xl">
              {t("pretrade.hero.body")}
            </p>

            <form className="pretrade-reveal mt-10" onSubmit={handleSubmit}>
              <label htmlFor="pretrade-input" className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
                {t("pretrade.form.label")}
              </label>
              <textarea
                id="pretrade-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t("pretrade.form.placeholder")}
                aria-describedby="pretrade-help"
                className="mt-3 min-h-40 w-full resize-y rounded-hero border border-hairline bg-bone p-5 font-mono text-sm leading-[1.5] text-ink outline-none transition-colors placeholder:text-mist hover:border-ember/60 focus:border-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember tabular"
              />
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p id="pretrade-help" className="max-w-xl font-mono text-xs uppercase tracking-[0.12em] text-mist">
                  {t("pretrade.form.help")}
                </p>
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="min-h-14 rounded-card bg-ember px-8 text-sm font-semibold text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:cursor-wait disabled:opacity-70"
                >
                  {status === "loading" ? t("pretrade.form.checking") : t("pretrade.form.check")}
                </button>
              </div>
            </form>

            <div className="pretrade-reveal mt-6 flex flex-wrap gap-2">
              {sampleInputs.map((sample) => (
                <button
                  key={sample.key}
                  type="button"
                  onClick={() => setInput(sample.value)}
                  className="rounded-full border border-hairline bg-white px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-slate outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  {t(sample.key)}
                </button>
              ))}
            </div>
          </div>

          <aside className="pretrade-reveal rounded-hero bg-cobalt p-6 text-white shadow-2xl shadow-cobalt/20 sm:p-8 lg:p-10">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/65">
              {t("pretrade.preview.eyebrow")}
            </p>
            <div className="mt-10 space-y-4">
              {(["safe", "caution", "danger"] as const).map((verdict) => (
                <div key={verdict} className="rounded-card border border-white/18 bg-white/10 p-5">
                  <span className={`inline-flex rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${verdictClass[verdict]}`}>
                    {t(verdictLabelKey[verdict])}
                  </span>
                  <p className="mt-4 text-sm leading-[1.45] text-white/76">
                    {t(verdictPreviewKey[verdict])}
                  </p>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="bg-bone px-5 py-16 sm:px-12 lg:px-20 lg:py-24 2xl:px-32">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-hero border border-hairline bg-white p-6 sm:p-8 lg:p-10">
            {status === "idle" ? <EmptyState /> : null}
            {status === "loading" ? <LoadingState /> : null}
            {status === "error" ? <ErrorState /> : null}
            {result ? (
              <ResultPanel
                refNode={resultRef}
                result={result}
                reduceMotion={prefersReducedMotion}
                verdictLabel={verdictLabel}
              />
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}

function EmptyState() {
  const { t } = useLocale();
  return (
    <div className="py-10 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
        {t("pretrade.empty.eyebrow")}
      </p>
      <h2 className="mt-4 font-serif text-[clamp(36px,5vw,72px)] leading-none tracking-[-0.02em] text-ink">
        {t("pretrade.empty.title")}
      </h2>
      <p className="mx-auto mt-5 max-w-2xl text-base leading-[1.5] text-char">
        {t("pretrade.empty.body")}
      </p>
    </div>
  );
}

function LoadingState() {
  const { t } = useLocale();
  return (
    <div className="py-10" role="status" aria-live="polite">
      <div className="h-2 overflow-hidden rounded-full bg-bone">
        <div className="pulse-loading-sweep h-full w-2/5 rounded-full bg-ember" />
      </div>
      <h2 className="pulse-loading-line mt-8 font-serif text-[clamp(36px,5vw,72px)] leading-none tracking-[-0.02em] text-ink">
        {t("pretrade.loading.title")}
      </h2>
      <p className="pulse-loading-line mt-5 max-w-2xl text-base leading-[1.5] text-char [animation-delay:90ms]">
        {t("pretrade.loading.body")}
      </p>
    </div>
  );
}

function ErrorState() {
  const { t } = useLocale();
  return (
    <div className="py-10" role="status" aria-live="polite">
      <span className="inline-flex rounded-full bg-amber px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-ink">
        {t("pretrade.verdict.caution")}
      </span>
      <h2 className="mt-5 font-serif text-[clamp(36px,5vw,72px)] leading-none tracking-[-0.02em] text-ink">
        {t("pretrade.error.title")}
      </h2>
      <p className="mt-5 max-w-2xl text-base leading-[1.5] text-char">
        {t("pretrade.error.body")}
      </p>
    </div>
  );
}

function ResultPanel({
  refNode,
  result,
  reduceMotion,
  verdictLabel,
}: {
  refNode: RefObject<HTMLElement | null>;
  result: FirewallResult;
  reduceMotion: boolean;
  verdictLabel: string;
}) {
  const { t } = useLocale();
  const verdictCharacters = Array.from(verdictLabel);

  return (
    <article ref={refNode} className="opacity-100">
      <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div>
          <span className={`inline-flex rounded-full px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] ${verdictClass[result.verdict]}`}>
            {verdictCharacters.map((character, index) => (
              <span
                key={`${character}-${index}`}
                className="pretrade-verdict-char inline-block"
                style={{ clipPath: reduceMotion ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)" }}
              >
                {character === " " ? "\u00A0" : character}
              </span>
            ))}
          </span>
          <h2 className={`mt-6 font-serif text-[clamp(48px,7vw,104px)] leading-[0.92] tracking-[-0.02em] ${verdictTextClass[result.verdict]}`}>
            {result.title}
          </h2>
        </div>
        <div
          className="pretrade-result-explanation"
          style={{ clipPath: reduceMotion ? "inset(0% 0% 0% 0%)" : "inset(18% 0% 0% 0%)", opacity: reduceMotion ? 1 : 0 }}
        >
          <p className="text-lg leading-[1.55] text-char sm:text-xl">
            {result.explanation}
          </p>
          <div
            className="pretrade-result-detail mt-6 rounded-hero bg-bone p-5"
            style={{ clipPath: reduceMotion ? "inset(0% 0% 0% 0%)" : "inset(18% 0% 0% 0%)", opacity: reduceMotion ? 1 : 0 }}
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("pretrade.result.reason")}
            </p>
            <p className="mt-3 text-base leading-[1.5] text-char">{result.reason}</p>
          </div>
          <div
            className="pretrade-result-detail mt-4 rounded-hero border border-hairline bg-white p-5"
            style={{ clipPath: reduceMotion ? "inset(0% 0% 0% 0%)" : "inset(18% 0% 0% 0%)", opacity: reduceMotion ? 1 : 0 }}
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("pretrade.result.recommendation")}
            </p>
            <p className="mt-3 text-base leading-[1.5] text-char">
              {result.recommendation}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-hero bg-bone p-5 sm:p-6">
          <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
            {t("pretrade.result.decodedFacts")}
          </h3>
          <dl className="mt-5 space-y-3">
            {result.target.facts.map((item, index) => (
              <div key={`${item.label}-${index}`} className="grid gap-2 border-t border-hairline pt-3 sm:grid-cols-[0.42fr_0.58fr]">
                <dt className="font-mono text-xs uppercase tracking-[0.12em] text-slate">
                  {item.label}
                </dt>
                <dd className="break-words font-mono text-sm text-ink tabular [overflow-wrap:anywhere]">
                  {item.value.startsWith("0x") ? truncateMiddle(item.value) : item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-hero border border-hairline bg-white p-5 sm:p-6">
          <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
            {t("pretrade.result.riskSignals")}
          </h3>
          <div className="mt-5 flex flex-wrap gap-2">
            {result.target.riskSignals.length > 0 ? (
              result.target.riskSignals.map((signal) => (
                <span key={signal} className="rounded-full bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-slate">
                  {signal}
                </span>
              ))
            ) : (
              <span className="rounded-full bg-verde px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-white">
                {t("pretrade.result.noSignals")}
              </span>
            )}
          </div>
          {result.target.decodedCall ? (
            <div className="mt-8 border-t border-hairline pt-5">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
                {t("pretrade.result.selector")}
              </p>
              <p className="mt-3 font-mono text-sm text-ink tabular">
                {result.target.decodedCall.selector}
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </article>
  );
}
