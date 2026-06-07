"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { SiteHeader } from "@/components/common/SiteHeader";
import { LocaleProvider, useLocale } from "@/components/i18n/LocaleProvider";
import {
  dimensionLabelKeys,
  type MessageKey,
} from "@/lib/i18n/messages";
import {
  DEMO_WALLETS,
  LIVE_SAMPLE_ADDRESS,
  PRIMARY_DEMO_ADDRESS,
} from "@/lib/report/registry";
import type { DimensionKey, Locale } from "@/lib/report/schema";

gsap.registerPlugin(ScrollTrigger);

const storySteps = [
  {
    number: "01",
    titleKey: "landing.story.scan.title",
    bodyKey: "landing.story.scan.body",
  },
  {
    number: "02",
    titleKey: "landing.story.understand.title",
    bodyKey: "landing.story.understand.body",
  },
  {
    number: "03",
    titleKey: "landing.story.protect.title",
    bodyKey: "landing.story.protect.body",
  },
] satisfies Array<{ number: string; titleKey: MessageKey; bodyKey: MessageKey }>;

const readTargets = [
  "landing.readTarget.meth",
  "landing.readTarget.cmeth",
  "landing.readTarget.usdy",
  "landing.readTarget.usde",
  "landing.readTarget.musd",
  "landing.readTarget.fbtc",
  "landing.readTarget.mi4",
  "landing.readTarget.approvals",
  "landing.readTarget.oracle",
  "landing.readTarget.protocolAge",
  "landing.readTarget.liquidity",
  "landing.readTarget.hash",
] satisfies MessageKey[];

const findings = [
  {
    labelKey: "dimension.concentration",
    titleKey: "landing.finding.concentration.title",
    bodyKey: "landing.finding.concentration.body",
    className: "bg-cobalt text-white",
    dotClassName: "bg-acid",
  },
  {
    labelKey: "landing.finding.approvals.label",
    titleKey: "landing.finding.approvals.title",
    bodyKey: "landing.finding.approvals.body",
    className: "bg-ember-soft text-ink",
    dotClassName: "bg-crimson",
  },
  {
    labelKey: "landing.finding.proof.label",
    titleKey: "landing.finding.proof.title",
    bodyKey: "landing.finding.proof.body",
    className: "bg-bone text-ink",
    dotClassName: "bg-ember",
  },
] satisfies Array<{
  labelKey: MessageKey;
  titleKey: MessageKey;
  bodyKey: MessageKey;
  className: string;
  dotClassName: string;
}>;

const riskRows = [
  { key: "concentration", weight: 25 },
  { key: "liquidity", weight: 15 },
  { key: "depeg", weight: 20 },
  { key: "protocol", weight: 25 },
  { key: "approval", weight: 15 },
] satisfies Array<{ key: DimensionKey; weight: number }>;

const sampleWalletCopy = [
  {
    labelKey: "landing.sample.healthy.label",
    titleKey: "landing.sample.healthy.title",
  },
  {
    labelKey: "landing.sample.risky.label",
    titleKey: "landing.sample.risky.title",
  },
] satisfies Array<{ labelKey: MessageKey; titleKey: MessageKey }>;

export default function PulseLanding({ locale }: { locale: Locale }) {
  return (
    <LocaleProvider initialLocale={locale}>
      <PulseLandingContent />
    </LocaleProvider>
  );
}

function PulseLandingContent() {
  const rootRef = useRef<HTMLElement | null>(null);
  const router = useRouter();
  const [address, setAddress] = useState("");
  const { t } = useLocale();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const cleanupListeners: Array<() => void> = [];
    let lenis: Lenis | null = null;
    let animationFrame = 0;

    const ctx = gsap.context(() => {
      const revealLines = gsap.utils.toArray<HTMLElement>(
        ".pulse-reveal-line",
      );
      const revealBlocks = gsap.utils.toArray<HTMLElement>(
        ".pulse-copy-reveal",
      );
      const heartbeat = root.querySelector<SVGPathElement>(
        ".pulse-heartbeat-path",
      );

      if (reduceMotion) {
        gsap.set([...revealLines, ...revealBlocks], {
          clipPath: "inset(0% 0% 0% 0%)",
          opacity: 1,
          y: 0,
          yPercent: 0,
          clearProps: "transform",
        });
        if (heartbeat) {
          gsap.set(heartbeat, { opacity: 1, strokeDashoffset: 0 });
        }
        gsap.to(".pulse-reduced-fade", {
          opacity: 1,
          duration: 0.2,
          ease: "none",
          stagger: 0.04,
        });
        return;
      }

      lenis = new Lenis({
        duration: 1.15,
        easing: (time) => 1 - Math.pow(1 - time, 4),
        smoothWheel: true,
      });
      lenis.on("scroll", ScrollTrigger.update);

      const raf = (time: number) => {
        lenis?.raf(time);
        animationFrame = requestAnimationFrame(raf);
      };
      animationFrame = requestAnimationFrame(raf);

      gsap.set(revealLines, {
        clipPath: "inset(100% 0% 0% 0%)",
        yPercent: 80,
      });
      gsap.set(revealBlocks, {
        clipPath: "inset(100% 0% 0% 0%)",
        yPercent: 32,
      });

      const loadTimeline = gsap.timeline({
        delay: 0.3,
        defaults: { duration: 0.95, ease: "power4.out" },
      });

      loadTimeline
        .to(revealLines, {
          clipPath: "inset(0% 0% 0% 0%)",
          yPercent: 0,
          stagger: 0.1,
        })
        .to(
          revealBlocks,
          {
            clipPath: "inset(0% 0% 0% 0%)",
            yPercent: 0,
            stagger: 0.08,
          },
          "-=0.72",
        );

      if (heartbeat) {
        const pathLength = heartbeat.getTotalLength();
        gsap.set(heartbeat, {
          opacity: 1,
          strokeDasharray: pathLength,
          strokeDashoffset: pathLength,
        });
        loadTimeline.to(
          heartbeat,
          {
            strokeDashoffset: 0,
            duration: 1.6,
            ease: "power2.inOut",
          },
          "-=0.58",
        );
      }

      gsap
        .timeline({
          scrollTrigger: {
            trigger: ".pulse-story",
            start: "top bottom",
            end: "top top",
            scrub: 0.9,
          },
        })
        .to(".pulse-hero-inner", { yPercent: -18, autoAlpha: 0.42, ease: "none" })
        .to(
          ".pulse-hero-mark",
          { xPercent: 16, autoAlpha: 0.18, ease: "none" },
          "<",
        );

      gsap.set(".pulse-story-fill", {
        scaleX: 0,
        transformOrigin: "left center",
      });

      gsap
        .timeline({
          scrollTrigger: {
            trigger: ".pulse-story",
            start: "top top",
            end: "+=1600",
            scrub: 0.85,
            pin: true,
            anticipatePin: 1,
          },
        })
        .fromTo(
          ".pulse-story-title",
          { clipPath: "inset(100% 0% 0% 0%)", yPercent: 34 },
          { clipPath: "inset(0% 0% 0% 0%)", yPercent: 0, duration: 0.24 },
        )
        .fromTo(
          ".pulse-story-rule",
          { scaleX: 0, transformOrigin: "left center" },
          { scaleX: 1, duration: 0.18 },
          "<",
        )
        .to(".pulse-story-fill", { scaleX: 1, duration: 0.46 }, "+=0.04")
        .fromTo(
          ".pulse-step",
          { clipPath: "inset(100% 0% 0% 0%)", yPercent: 30 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            yPercent: 0,
            stagger: 0.08,
            duration: 0.34,
          },
          "-=0.24",
        );

      gsap.utils.toArray<HTMLElement>(".pulse-scroll-reveal").forEach((item) => {
        gsap.fromTo(
          item,
          { clipPath: "inset(100% 0% 0% 0%)", yPercent: 18 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            yPercent: 0,
            duration: 0.9,
            ease: "power4.out",
            scrollTrigger: {
              trigger: item,
              start: "top 82%",
              once: true,
            },
          },
        );
      });

      const score = root.querySelector<HTMLElement>(".pulse-count");
      const scoreRing = root.querySelector<SVGCircleElement>(".pulse-score-ring");
      if (score) {
        const counter = { value: 0 };
        gsap.to(counter, {
          value: 82,
          duration: 1.2,
          ease: "power4.out",
          scrollTrigger: {
            trigger: ".pulse-score-card",
            start: "top 72%",
            once: true,
          },
          onUpdate: () => {
            score.textContent = String(Math.round(counter.value)).padStart(2, "0");
          },
        });
      }
      if (scoreRing) {
        gsap.fromTo(
          scoreRing,
          { strokeDashoffset: 100 },
          {
            strokeDashoffset: 18,
            duration: 1.2,
            ease: "power4.out",
            scrollTrigger: {
              trigger: ".pulse-score-card",
              start: "top 72%",
              once: true,
            },
          },
        );
      }

      const cursor = root.querySelector<HTMLElement>(".pulse-cursor");
      const hero = root.querySelector<HTMLElement>(".pulse-hero");
      if (cursor && hero && window.matchMedia("(pointer: fine)").matches) {
        const xTo = gsap.quickTo(cursor, "x", { duration: 0.18, ease: "power3.out" });
        const yTo = gsap.quickTo(cursor, "y", { duration: 0.18, ease: "power3.out" });
        const showCursor = () => gsap.to(cursor, { autoAlpha: 1, duration: 0.2 });
        const hideCursor = () => gsap.to(cursor, { autoAlpha: 0, duration: 0.2 });
        const moveCursor = (event: PointerEvent) => {
          xTo(event.clientX - 22);
          yTo(event.clientY - 22);
        };

        hero.addEventListener("pointerenter", showCursor);
        hero.addEventListener("pointerleave", hideCursor);
        hero.addEventListener("pointermove", moveCursor);
        cleanupListeners.push(() => {
          hero.removeEventListener("pointerenter", showCursor);
          hero.removeEventListener("pointerleave", hideCursor);
          hero.removeEventListener("pointermove", moveCursor);
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach((element) => {
        const move = (event: PointerEvent) => {
          const rect = element.getBoundingClientRect();
          const x = Math.max(
            -10,
            Math.min(10, (event.clientX - rect.left - rect.width / 2) * 0.18),
          );
          const y = Math.max(
            -8,
            Math.min(8, (event.clientY - rect.top - rect.height / 2) * 0.18),
          );
          gsap.to(element, { x, y, duration: 0.28, ease: "power3.out", overwrite: "auto" });
        };
        const leave = () => {
          gsap.to(element, { x: 0, y: 0, duration: 0.36, ease: "power3.out" });
        };

        element.addEventListener("pointermove", move);
        element.addEventListener("pointerleave", leave);
        cleanupListeners.push(() => {
          element.removeEventListener("pointermove", move);
          element.removeEventListener("pointerleave", leave);
        });
      });

      ScrollTrigger.refresh();
    }, root);

    return () => {
      cleanupListeners.forEach((cleanup) => cleanup());
      ScrollTrigger.getAll().forEach((trigger) => {
        const triggerElement = trigger.trigger;
        if (triggerElement instanceof Node && root.contains(triggerElement)) {
          trigger.kill();
        }
      });
      ctx.revert();
      if (animationFrame) cancelAnimationFrame(animationFrame);
      lenis?.destroy();
    };
  }, []);

  const goToScan = (target: string) => {
    const trimmed = target.trim();
    router.push(`/scan/${encodeURIComponent(trimmed || PRIMARY_DEMO_ADDRESS)}`);
  };

  const handleSubmit = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    goToScan(address);
  };

  return (
    <main id="top" ref={rootRef} className="overflow-hidden bg-white font-sans text-ink">
      <section className="pulse-hero relative min-h-screen bg-white px-5 py-6 sm:px-12 lg:px-20 2xl:px-32">
        <div className="pulse-cursor pointer-events-none fixed left-0 top-0 z-50 hidden h-11 w-11 rounded-full border border-ember bg-ember/10 opacity-0 mix-blend-multiply md:block" />
        <SiteHeader active="scan" scanHref="#top" />

        <div className="pulse-hero-inner relative z-10 mx-auto grid min-h-[calc(100vh-88px)] w-full max-w-7xl items-center gap-12 py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)] lg:py-20">
          <div>
            <p className="pulse-copy-reveal inline-flex rounded-full border border-hairline bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("landing.hero.badge")}
            </p>

            <h1 className="mt-8 max-w-5xl font-serif text-[clamp(64px,11vw,160px)] leading-[0.88] tracking-[-0.02em] text-ink">
              <span className="block overflow-hidden pb-2">
                <span className="pulse-reveal-line block">
                  {t("landing.hero.line1")}
                </span>
              </span>
              <span className="block overflow-hidden pb-2">
                <span className="pulse-reveal-line block text-ember">
                  {t("landing.hero.line2")}
                </span>
              </span>
              <span className="block overflow-hidden pb-2">
                <span className="pulse-reveal-line block">
                  {t("landing.hero.line3")}
                </span>
              </span>
              <span className="block overflow-hidden pb-2">
                <span className="pulse-reveal-line block">
                  {t("landing.hero.line4")}
                </span>
              </span>
            </h1>

            <svg
              className="pulse-hero-mark mt-9 h-14 w-full max-w-xl text-ember sm:h-16"
              viewBox="0 0 520 64"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className="pulse-heartbeat-path opacity-0"
                d="M4 33H154L175 33L194 10L215 56L237 15L257 47L279 33H516"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <p className="pulse-copy-reveal mt-9 max-w-2xl text-lg leading-[1.5] text-char sm:text-xl">
              {t("landing.hero.body")}
            </p>

            <form
              className="pulse-copy-reveal mt-10 grid w-full max-w-2xl gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
              onSubmit={handleSubmit}
            >
              <label className="sr-only" htmlFor="wallet-address">
                {t("landing.form.label")}
              </label>
              <input
                id="wallet-address"
                type="text"
                inputMode="text"
                placeholder={t("landing.form.placeholder")}
                aria-describedby="wallet-address-help"
                data-magnetic
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="min-h-14 rounded-card border border-hairline bg-bone px-5 font-mono text-sm text-ink outline-none transition-colors placeholder:text-mist hover:border-ember/60 focus:border-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember tabular"
              />
              <button
                type="submit"
                data-magnetic
                className="min-h-14 rounded-card bg-ember px-8 text-sm font-semibold text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
              >
                {t("landing.form.scan")}
              </button>
            </form>
            <div className="pulse-copy-reveal mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-mist">
                {t("landing.sample.intro")}
              </span>
              <div className="flex flex-wrap gap-2">
                {DEMO_WALLETS.map((wallet, index) => (
                  <button
                    key={wallet.address}
                    type="button"
                    onClick={() => goToScan(wallet.address)}
                    title={t(sampleWalletCopy[index]?.titleKey ?? "landing.sample.healthy.title")}
                    className="rounded-full border border-hairline bg-white px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-slate outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                  >
                    {t(sampleWalletCopy[index]?.labelKey ?? "landing.sample.healthy.label")}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => goToScan(LIVE_SAMPLE_ADDRESS)}
                  title={t("landing.sample.live.title")}
                  className="rounded-full bg-ember px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  {t("landing.sample.live.label")}
                </button>
              </div>
            </div>
            <p
              id="wallet-address-help"
              className="pulse-copy-reveal mt-5 max-w-xl font-mono text-xs uppercase tracking-[0.14em] text-mist"
            >
              {t("landing.form.help")}
            </p>
          </div>

          <aside className="pulse-copy-reveal relative hidden lg:block" aria-label={t("landing.preview.aria")}>
            <div className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-ember-soft" />
            <div className="absolute -right-8 bottom-8 h-32 w-32 rounded-full bg-acid" />
            <div className="relative rounded-hero border border-hairline bg-bone p-4 shadow-2xl shadow-ink/10">
              <div className="rounded-card bg-white p-7">
                <div className="flex items-start justify-between gap-8">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">{t("landing.preview.label")}</p>
                    <p className="mt-5 font-serif text-[clamp(40px,5vw,76px)] leading-none tracking-[-0.02em] text-ink">{t("landing.preview.band")}</p>
                  </div>
                  <div className="rounded-card bg-cobalt px-5 py-4 text-white">
                    <span className="block font-mono text-5xl leading-none tabular">82</span>
                    <span className="mt-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-white/70">{t("landing.preview.score")}</span>
                  </div>
                </div>
                <div className="mt-8 space-y-3">
                  {riskRows.slice(0, 3).map((row) => (
                    <div key={row.key} className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-hairline pt-3">
                      <span className="text-sm text-char">{t(dimensionLabelKeys[row.key])}</span>
                      <span className="font-mono text-xs uppercase tracking-[0.12em] text-slate tabular">{t("landing.riskModel.weight", { weight: row.weight })}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="pulse-story relative min-h-screen overflow-hidden bg-cobalt px-5 py-24 text-white sm:px-12 lg:px-20 2xl:px-32">
        <div className="pulse-story-fill absolute inset-y-0 left-0 w-full bg-cobalt-deep" />
        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-192px)] max-w-7xl flex-col justify-between gap-14">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/70">
              {t("landing.story.eyebrow")}
            </p>
            <h2 className="pulse-story-title mt-6 max-w-5xl font-serif text-[clamp(48px,7vw,112px)] leading-[0.94] tracking-[-0.02em]">
              {t("landing.story.heading")}
            </h2>
            <div className="pulse-story-rule mt-8 h-px w-full bg-white/45" />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {storySteps.map((step) => (
              <article key={step.number} className="pulse-step rounded-hero border border-white/20 bg-white p-6 text-ink sm:p-8">
                <span className="font-mono text-sm uppercase tracking-[0.18em] text-cobalt tabular">{step.number}</span>
                <h3 className="mt-8 font-serif text-[clamp(36px,4vw,64px)] leading-none tracking-[-0.02em]">{t(step.titleKey)}</h3>
                <p className="mt-5 text-base leading-[1.5] text-char">{t(step.bodyKey)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-24 sm:px-12 lg:px-20 lg:py-32 2xl:px-32">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div className="pulse-scroll-reveal">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">{t("landing.reads.eyebrow")}</p>
            <h2 className="mt-5 max-w-2xl font-serif text-[clamp(44px,6vw,96px)] leading-[0.96] tracking-[-0.02em] text-ink">
              {t("landing.reads.heading")}
            </h2>
          </div>
          <p className="pulse-scroll-reveal max-w-2xl text-lg leading-[1.5] text-char">
            {t("landing.reads.body")}
          </p>
        </div>

        <div className="mt-14 overflow-hidden border-y border-hairline py-5">
          <div className="pulse-marquee-track flex w-max gap-3 font-mono text-xs uppercase tracking-[0.16em] text-slate tabular">
            {[...readTargets, ...readTargets].map((target, index) => (
              <span key={`${target}-${index}`} className="rounded-full border border-hairline bg-bone px-4 py-3">
                {t(target)}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-[1fr_0.95fr] lg:items-stretch">
          <article className="pulse-score-card pulse-scroll-reveal rounded-hero bg-cobalt p-6 text-white sm:p-8 lg:p-10">
            <div className="grid gap-8 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="relative h-48 w-48">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="8" />
                  <circle className="pulse-score-ring" cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeDasharray="100" strokeDashoffset="100" strokeLinecap="round" strokeWidth="8" pathLength="100" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="pulse-count font-mono text-7xl leading-none tabular">00</span>
                  <span className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70">{t("landing.preview.score")}</span>
                </div>
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/65">{t("landing.score.label")}</p>
                <h3 className="mt-5 font-serif text-[clamp(40px,5vw,72px)] leading-none tracking-[-0.02em]">{t("landing.score.heading")}</h3>
                <p className="mt-5 max-w-xl text-base leading-[1.5] text-white/80">
                  {t("landing.score.body")}
                </p>
              </div>
            </div>
          </article>

          <div className="pulse-scroll-reveal rounded-hero border border-hairline bg-bone p-6 sm:p-8 lg:p-10">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate">{t("landing.riskModel.eyebrow")}</p>
            <div className="mt-8 space-y-4">
              {riskRows.map((row) => (
                <div key={row.key} className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-hairline pt-4">
                  <span className="text-base text-char">{t(dimensionLabelKeys[row.key])}</span>
                  <span className="font-mono text-xs uppercase tracking-[0.14em] text-slate tabular">{t("landing.riskModel.weight", { weight: row.weight })}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-bone px-5 py-24 sm:px-12 lg:px-20 lg:py-32 2xl:px-32">
        <div className="mx-auto max-w-7xl">
          <div className="pulse-scroll-reveal max-w-4xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">{t("landing.findings.eyebrow")}</p>
            <h2 className="mt-5 font-serif text-[clamp(44px,6vw,96px)] leading-[0.96] tracking-[-0.02em] text-ink">
              {t("landing.findings.heading")}
            </h2>
          </div>

          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {findings.map((finding) => (
              <article key={finding.labelKey} className={`pulse-scroll-reveal min-h-96 rounded-hero p-6 sm:p-8 ${finding.className}`}>
                <div className="flex items-center justify-between gap-6">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] opacity-70">{t(finding.labelKey)}</span>
                  <span className={`h-3 w-3 rounded-full ${finding.dotClassName}`} />
                </div>
                <h3 className="mt-16 font-serif text-[clamp(32px,3.7vw,56px)] leading-[0.98] tracking-[-0.02em]">{t(finding.titleKey)}</h3>
                <p className="mt-6 text-base leading-[1.5] opacity-80">{t(finding.bodyKey)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
        <div className="pulse-scroll-reveal mx-auto grid max-w-7xl overflow-hidden rounded-hero bg-cobalt text-white lg:grid-cols-[1fr_auto]">
          <div className="p-7 sm:p-10 lg:p-14">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/70">{t("landing.cta.eyebrow")}</p>
            <h2 className="mt-5 max-w-3xl font-serif text-[clamp(44px,6vw,92px)] leading-[0.94] tracking-[-0.02em]">
              {t("landing.cta.heading")}
            </h2>
          </div>
          <div className="flex items-end border-t border-white/20 p-7 sm:p-10 lg:border-l lg:border-t-0 lg:p-14">
            <button
              type="button"
              data-magnetic
              onClick={() => goToScan(PRIMARY_DEMO_ADDRESS)}
              className="min-h-14 rounded-card bg-white px-8 text-sm font-semibold text-cobalt outline-none transition-colors hover:bg-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {t("landing.form.scan")}
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-bone px-5 py-16 sm:px-12 lg:px-20 2xl:px-32">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 border-t border-hairline pt-10 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-serif text-3xl uppercase tracking-[-0.02em] text-ink">{t("brand.name")}</span>
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-slate">
            {t("landing.footer.status")}
          </span>
        </div>
      </footer>
    </main>
  );
}
