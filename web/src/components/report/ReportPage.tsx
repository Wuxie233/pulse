"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { LocaleProvider, useLocale } from "@/components/i18n/LocaleProvider";
import { AgentIdentityBadge } from "@/components/report/AgentIdentityBadge";
import RiskRadar from "@/components/report/RiskRadar";
import {
  CustomGatewayBlockedError,
  generateNarrativeViaCustomGateway,
} from "@/lib/ai/customGateway";
import type { AgentIdentityConfig } from "@/lib/chain/agentIdentityTypes";
import {
  aiLoadingLines,
  assetCategoryLabels,
  bandLabels,
  severityLabels,
  type MessageKey,
} from "@/lib/i18n/messages";
import { categoryColor, severityColor } from "@/lib/design/tokens";
import { usePrefersReducedMotion } from "@/lib/motion/usePrefersReducedMotion";
import { isCustomGatewayActive, useAiSettings } from "@/lib/settings/aiSettings";
import {
  narrativeRequestSchema,
  narrativeResponseSchema,
  type AiReport,
  type HealthBand,
  type Locale,
  type Report,
} from "@/lib/report/schema";

gsap.registerPlugin(ScrollTrigger);

type ReportPageProps = {
  agentIdentity: AgentIdentityConfig | null;
  report: Report;
  locale: Locale;
};

type ReportContentProps = {
  agentIdentity: AgentIdentityConfig | null;
  report: Report;
};

type NarrativeStatus = "idle" | "loading" | "streaming" | "error" | "ready";

type ProofStatus = "idle" | "checking" | "publishing" | "published" | "error";

type ProofView = {
  status: "published";
  txHash: string | null;
  contractAddress: string | null;
  network: string;
  chainId: number;
  reportHash: string;
  portfolioHash: string;
  publishedAt: number;
  explorer: string | null;
  score: number | null;
  agent: string | null;
};

type ProofState = {
  status: ProofStatus;
  proof: ProofView | null;
  error: string | null;
};

type OnchainProof = {
  wallet: string;
  score: number;
  reportHash: string;
  portfolioHash: string;
  timestamp: number;
  agent: string;
};

type PublishProofResult = {
  txHash: string;
  contractAddress: string;
  chainId: number;
  reportHash: string;
  portfolioHash: string;
  publishedAt: number;
  explorer: string | null;
};

type Formatters = {
  usd: Intl.NumberFormat;
  amount: Intl.NumberFormat;
};

const bandTone: Record<HealthBand, string> = {
  Healthy: "bg-forest text-white",
  Watch: "bg-acid text-ink",
  Strained: "bg-ember text-white",
  Critical: "bg-crimson text-white",
};

const findingCardClass = [
  "bg-cobalt text-white",
  "bg-ember-soft text-ink",
  "border border-hairline bg-bone text-ink",
];

const proofNetwork = "Pulse Proof Chain";
const proofChainId = 31337;

function truncateMiddle(value: string, start = 6, end = 4) {
  if (value.length <= start + end) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

function chainLabel(chainId: number, t: ReturnType<typeof useLocale>["t"]) {
  if (chainId === 5000) return t("report.chain.mainnet");
  if (chainId === 5003) return t("report.chain.sepolia");
  return `${t("report.chain.generic")} ${chainId}`;
}

function proofStorageKey(address: string) {
  return `pulse-proof:${address.toLowerCase()}`;
}

function proofViewFromReport(proof: Report["proof"]): ProofView | null {
  if (proof.status !== "published") return null;

  return {
    ...proof,
    explorer: null,
    score: null,
    agent: null,
  };
}

function proofViewFromPublish(proof: PublishProofResult, score: number): ProofView {
  return {
    status: "published",
    txHash: proof.txHash,
    contractAddress: proof.contractAddress,
    network: proofNetwork,
    chainId: proof.chainId,
    reportHash: proof.reportHash,
    portfolioHash: proof.portfolioHash,
    publishedAt: proof.publishedAt,
    explorer: proof.explorer,
    score,
    agent: null,
  };
}

function proofViewFromOnchain(onchain: OnchainProof, cached: ProofView | null): ProofView {
  return {
    status: "published",
    txHash: cached?.txHash ?? null,
    contractAddress: cached?.contractAddress ?? null,
    network: cached?.network ?? proofNetwork,
    chainId: cached?.chainId ?? proofChainId,
    reportHash: onchain.reportHash,
    portfolioHash: onchain.portfolioHash,
    publishedAt: onchain.timestamp,
    explorer: cached?.explorer ?? null,
    score: onchain.score,
    agent: onchain.agent,
  };
}

function initialProofState(proof: Report["proof"]): ProofState {
  const published = proofViewFromReport(proof);
  return {
    status: published ? "published" : "idle",
    proof: published,
    error: null,
  };
}

function readStoredProof(address: string): ProofView | null {
  try {
    const stored = window.localStorage.getItem(proofStorageKey(address));
    if (!stored) return null;
    const parsed = JSON.parse(stored) as ProofView;
    if (parsed.status !== "published") return null;
    return parsed;
  } catch {
    return null;
  }
}

function storeProof(address: string, proof: ProofView) {
  try {
    window.localStorage.setItem(proofStorageKey(address), JSON.stringify(proof));
  } catch {
    return;
  }
}

function proofButtonLabel(status: ProofStatus, t: ReturnType<typeof useLocale>["t"]) {
  if (status === "checking") return t("report.proof.checking");
  if (status === "publishing") return t("report.proof.publishing");
  if (status === "published") return t("report.proof.published");
  return t("report.header.publishProof");
}

function explorerHref(explorer: string | null, txHash: string | null) {
  if (!explorer) return null;
  if (!txHash) return explorer;
  if (explorer.includes("{txHash}")) return explorer.replace("{txHash}", txHash);
  return `${explorer.replace(/\/$/, "")}/${txHash}`;
}

function formattersFor(locale: Locale): Formatters {
  const intlLocale = locale === "zh" ? "zh-CN" : "en-US";
  return {
    usd: new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }),
    amount: new Intl.NumberFormat(intlLocale, {
      maximumFractionDigits: 4,
    }),
  };
}

function bandSentence(locale: Locale, band: HealthBand, prefix: string) {
  const label = bandLabels[locale][band];
  return locale === "zh" ? `${prefix}${label}。` : `${prefix} ${label.toLowerCase()}.`;
}

function parseSseFrame(frame: string): { event: string; data: unknown } | null {
  let event = "message";
  const dataLines: string[] = [];

  for (const line of frame.split(/\r?\n/)) {
    if (line.startsWith("event:")) {
      event = line.slice("event:".length).trim();
    }
    if (line.startsWith("data:")) {
      dataLines.push(line.slice("data:".length).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  return { event, data: JSON.parse(dataLines.join("\n")) };
}

function chunkText(data: unknown) {
  if (
    typeof data === "object" &&
    data !== null &&
    "text" in data &&
    typeof data.text === "string"
  ) {
    return data.text;
  }

  return "";
}

function eventMessage(data: unknown) {
  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }

  return "Narrative stream failed";
}

function HeartbeatLine({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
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

export default function ReportPage({ agentIdentity, report, locale }: ReportPageProps) {
  return (
    <LocaleProvider initialLocale={locale}>
      <ReportContent agentIdentity={agentIdentity} report={report} />
    </LocaleProvider>
  );
}

function ReportContent({ agentIdentity, report }: ReportContentProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const { locale } = useLocale();
  const { settings } = useAiSettings();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [narrative, setNarrative] = useState<AiReport | null>(report.ai);
  const [status, setStatus] = useState<NarrativeStatus>(report.ai ? "ready" : "idle");
  const [aiFallback, setAiFallback] = useState(report.meta.aiFallback);
  const [narrativeErrorBodyKey, setNarrativeErrorBodyKey] =
    useState<MessageKey | null>(null);
  const [streamedSummary, setStreamedSummary] = useState("");
  const [typedSummary, setTypedSummary] = useState("");
  const [generatedLocale, setGeneratedLocale] = useState<Locale | null>(
    report.ai ? locale : null,
  );
  const [proofState, setProofState] = useState<ProofState>(() =>
    initialProofState(report.proof),
  );
  const [copiedProofValue, setCopiedProofValue] = useState<string | null>(null);

  const formatters = useMemo(() => formattersFor(locale), [locale]);

  useEffect(() => {
    setTypedSummary("");
    if (report.ai) {
      setNarrative(report.ai);
      setStatus("ready");
      setAiFallback(report.meta.aiFallback);
      setNarrativeErrorBodyKey(null);
      setStreamedSummary("");
      setGeneratedLocale(locale);
      return;
    }

    setNarrative(null);
    setStatus("idle");
    setAiFallback(false);
    setNarrativeErrorBodyKey(null);
    setStreamedSummary("");
    setGeneratedLocale(null);
  }, [report.address, report.ai, report.meta.aiFallback]);

  useEffect(() => {
    if (!streamedSummary) {
      setTypedSummary("");
      return;
    }

    if (prefersReducedMotion) {
      setTypedSummary(streamedSummary);
      return;
    }

    const sourceCharacters = Array.from(streamedSummary);
    const visibleCharacters = Array.from(typedSummary);

    if (!streamedSummary.startsWith(typedSummary) || visibleCharacters.length > sourceCharacters.length) {
      setTypedSummary("");
      return;
    }

    if (visibleCharacters.length >= sourceCharacters.length) return;

    const remainingCharacters = sourceCharacters.length - visibleCharacters.length;
    const interval = Math.max(12, Math.min(34, 300 / remainingCharacters));
    const timeout = window.setTimeout(() => {
      setTypedSummary(sourceCharacters.slice(0, visibleCharacters.length + 1).join(""));
    }, interval);

    return () => window.clearTimeout(timeout);
  }, [prefersReducedMotion, streamedSummary, typedSummary]);

  useEffect(() => {
    if (report.ai || !generatedLocale || generatedLocale === locale) return;
    setNarrative(null);
    setStatus("idle");
    setAiFallback(false);
    setNarrativeErrorBodyKey(null);
    setStreamedSummary("");
    setGeneratedLocale(null);
  }, [generatedLocale, locale, report.ai]);

  useEffect(() => {
    const controller = new AbortController();
    const reportProof = proofViewFromReport(report.proof);

    setProofState({
      status: reportProof ? "published" : "checking",
      proof: reportProof,
      error: null,
    });

    const checkProof = async () => {
      try {
        const response = await fetch(
          `/api/publish?address=${encodeURIComponent(report.address)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(`Proof lookup failed with ${response.status}`);
        }

        const payload = (await response.json()) as { onchain: OnchainProof | null };
        if (controller.signal.aborted) return;

        if (!payload.onchain) {
          setProofState({
            status: reportProof ? "published" : "idle",
            proof: reportProof,
            error: null,
          });
          return;
        }

        const cached = readStoredProof(report.address) ?? reportProof;
        setProofState({
          status: "published",
          proof: proofViewFromOnchain(payload.onchain, cached),
          error: null,
        });
      } catch {
        if (controller.signal.aborted) return;
        setProofState({
          status: reportProof ? "published" : "error",
          proof: reportProof,
          error: "lookup",
        });
      }
    };

    void checkProof();

    return () => controller.abort();
  }, [report.address, report.proof]);

  const publishProof = useCallback(async () => {
    setProofState((current) => ({
      status: "publishing",
      proof: current.proof,
      error: null,
    }));

    try {
      const response = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: report.address }),
      });
      const payload = (await response.json()) as {
        proof?: PublishProofResult;
        message?: string;
      };

      if (!response.ok || !payload.proof) {
        throw new Error(payload.message ?? `Proof publish failed with ${response.status}`);
      }

      const proof = proofViewFromPublish(payload.proof, report.score.overall);
      storeProof(report.address, proof);
      setProofState({ status: "published", proof, error: null });
    } catch {
      setProofState((current) => ({
        status: "error",
        proof: current.proof,
        error: "publish",
      }));
    }
  }, [report.address, report.score.overall]);

  const copyProofValue = useCallback(async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedProofValue(value);
    window.setTimeout(() => {
      setCopiedProofValue((current) => (current === value ? null : current));
    }, 1800);
  }, []);

  const generateNarrative = useCallback(async () => {
    setStatus("loading");
    setAiFallback(false);
    setNarrative(null);
    setStreamedSummary("");
    setNarrativeErrorBodyKey(null);

    if (isCustomGatewayActive(settings)) {
      try {
        const result = await generateNarrativeViaCustomGateway(report, locale, settings, {
          onSummaryToken: (token) => {
            setStatus("streaming");
            setStreamedSummary((current) => `${current}${token}`);
          },
        });
        setNarrative(result.ai);
        setAiFallback(result.aiFallback);
        setGeneratedLocale(locale);
        setStatus("ready");
      } catch (error) {
        setNarrativeErrorBodyKey(
          error instanceof CustomGatewayBlockedError
            ? "report.ai.gatewayBlockedBody"
            : "report.ai.gatewayErrorBody",
        );
        setNarrative(null);
        setStreamedSummary("");
        setStatus("error");
      }
      return;
    }

    const body = narrativeRequestSchema.parse({ address: report.address, locale });

    const runFallback = async () => {
      const response = await fetch("/api/narrative", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`Narrative request failed with ${response.status}`);
      }

      const parsed = narrativeResponseSchema.parse(await response.json());
      setStreamedSummary("");
      setNarrative(parsed.ai);
      setAiFallback(parsed.aiFallback);
      setNarrativeErrorBodyKey(null);
      setGeneratedLocale(locale);
      setStatus("ready");
    };

    try {
      const response = await fetch("/api/narrative/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`Narrative stream failed with ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Narrative stream is unavailable");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let streamFinished = false;

      const handleFrame = (frame: string) => {
        const parsedFrame = parseSseFrame(frame);
        if (!parsedFrame) return;

        if (parsedFrame.event === "chunk") {
          const text = chunkText(parsedFrame.data);
          if (!text) return;
          setStatus("streaming");
          setStreamedSummary((current) => `${current}${text}`);
          return;
        }

        if (parsedFrame.event === "done") {
          const parsed = narrativeResponseSchema.parse(parsedFrame.data);
          setNarrative(parsed.ai);
          setAiFallback(parsed.aiFallback);
          setGeneratedLocale(locale);
          setStatus("ready");
          streamFinished = true;
          return;
        }

        if (parsedFrame.event === "error") {
          throw new Error(eventMessage(parsedFrame.data));
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        frames.forEach(handleFrame);

        if (done) break;
      }

      if (buffer.trim()) handleFrame(buffer);
      if (!streamFinished) {
        throw new Error("Narrative stream ended before completion");
      }
    } catch {
      try {
        await runFallback();
      } catch {
        setNarrative(null);
        setStreamedSummary("");
        setNarrativeErrorBodyKey("report.ai.errorBody");
        setStatus("error");
      }
    }
  }, [locale, report, settings]);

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
      const scoreNode = root.querySelector<HTMLElement>(".report-score-count");
      const scoreRing = root.querySelector<SVGCircleElement>(".report-score-ring");
      const finalScore = report.score.overall;
      const finalOffset = 100 - finalScore;

      if (reduceMotion) {
        if (scoreNode) scoreNode.textContent = String(Math.round(finalScore));
        if (scoreRing) gsap.set(scoreRing, { strokeDashoffset: finalOffset });
        gsap.set(
          ".report-reveal, .report-finding, .report-action, .report-asset, .report-approval, .report-band-label",
          {
            opacity: 1,
            clipPath: "inset(0% 0% 0% 0%)",
            x: 0,
            y: 0,
            yPercent: 0,
            clearProps: "transform",
          },
        );
        gsap.to(".report-reduced-fade", {
          opacity: 1,
          duration: 0.2,
          ease: "none",
          stagger: 0.04,
        });
        return;
      }

      lenis = new Lenis({
        duration: 1.08,
        easing: (time) => 1 - Math.pow(1 - time, 4),
        smoothWheel: true,
      });
      lenis.on("scroll", ScrollTrigger.update);

      const raf = (time: number) => {
        lenis?.raf(time);
        animationFrame = requestAnimationFrame(raf);
      };
      animationFrame = requestAnimationFrame(raf);

      gsap.set(".report-reveal", {
        clipPath: "inset(100% 0% 0% 0%)",
        yPercent: 26,
      });
      const initialFindings = gsap.utils.toArray<HTMLElement>(".report-finding");
      if (initialFindings.length) {
        gsap.set(initialFindings, {
          clipPath: "inset(100% 0% 0% 0%)",
          yPercent: 24,
        });
      }
      const initialActions = gsap.utils.toArray<HTMLElement>(".report-action");
      if (initialActions.length) {
        gsap.set(initialActions, { x: -32, autoAlpha: 0 });
      }
      gsap.set(".report-asset", { autoAlpha: 0, y: 26 });
      gsap.set(".report-asset-stripe", {
        scaleY: 0,
        transformOrigin: "top center",
      });
      const initialApprovals = gsap.utils.toArray<HTMLElement>(".report-approval");
      if (initialApprovals.length) {
        gsap.set(initialApprovals, { autoAlpha: 0, y: 12 });
      }

      gsap
        .timeline({ defaults: { duration: 0.95, ease: "power4.out" } })
        .to(".report-header-line", {
          clipPath: "inset(0% 0% 0% 0%)",
          yPercent: 0,
          stagger: 0.08,
        })
        .fromTo(
          ".report-hero-card",
          { y: 28, autoAlpha: 0 },
          { y: 0, autoAlpha: 1 },
          "-=0.56",
        );

      const scoreTimeline = gsap.timeline({ delay: 0.28 });

      if (scoreNode) {
        const counter = { value: 0 };
        scoreTimeline.to(
          counter,
          {
            value: finalScore,
            duration: 1.2,
            ease: "power4.out",
            onUpdate: () => {
              scoreNode.textContent = String(Math.round(counter.value));
            },
          },
          0,
        );
      }

      if (scoreRing) {
        scoreTimeline.fromTo(
          scoreRing,
          { strokeDashoffset: 100 },
          {
            strokeDashoffset: finalOffset,
            duration: 1.2,
            ease: "power4.out",
          },
          0,
        );
      }

      scoreTimeline.fromTo(
        ".report-band-label",
        { clipPath: "inset(0% 100% 0% 0%)", x: 16 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          x: 0,
          duration: 0.62,
          ease: "power4.out",
        },
        "+=0.2",
      );

      const radarAxes = gsap.utils.toArray<SVGLineElement>(".report-radar-axis");
      radarAxes.forEach((axis) => {
        const length = axis.getTotalLength();
        gsap.set(axis, { strokeDasharray: length, strokeDashoffset: length });
      });
      gsap.set(".report-radar-polygon", {
        autoAlpha: 0,
        scale: 0.84,
        transformOrigin: "center center",
      });
      gsap.set(".report-radar-dot", {
        autoAlpha: 0,
        scale: 0,
        transformOrigin: "center center",
      });

      const isDesktopRadar = window.innerWidth >= 768;
      const radarTimeline = gsap.timeline({
        scrollTrigger: isDesktopRadar
          ? {
              trigger: ".report-radar-section",
              start: "top top",
              end: "+=900",
              scrub: 0.75,
              pin: ".report-radar-pin",
              anticipatePin: 1,
            }
          : {
              trigger: ".report-radar-card",
              start: "top 80%",
              once: true,
            },
      });

      radarTimeline
        .to(radarAxes, { strokeDashoffset: 0, stagger: 0.12, duration: 0.42 })
        .to(
          ".report-radar-dot",
          { autoAlpha: 1, scale: 1, stagger: 0.08, duration: 0.28 },
          "-=0.16",
        )
        .to(
          ".report-radar-polygon",
          { autoAlpha: 1, scale: 1, duration: 0.38 },
          "-=0.1",
        );

      gsap.utils.toArray<HTMLElement>(".report-reveal").forEach((item) => {
        if (item.classList.contains("report-header-line")) return;
        gsap.to(item, {
          clipPath: "inset(0% 0% 0% 0%)",
          yPercent: 0,
          duration: 0.9,
          ease: "power4.out",
          scrollTrigger: {
            trigger: item,
            start: "top 82%",
            once: true,
          },
        });
      });

      const findingsGrid = root.querySelector(".report-findings-grid");
      if (findingsGrid && initialFindings.length) {
        gsap.to(initialFindings, {
          clipPath: "inset(0% 0% 0% 0%)",
          yPercent: 0,
          stagger: 0.2,
          duration: 0.82,
          ease: "power4.out",
          scrollTrigger: {
            trigger: findingsGrid,
            start: "top 76%",
            once: true,
          },
        });
      }

      const actionList = root.querySelector(".report-action-list");
      if (actionList && initialActions.length) {
        gsap.to(initialActions, {
          x: 0,
          autoAlpha: 1,
          stagger: 0.1,
          duration: 0.72,
          ease: "power4.out",
          scrollTrigger: {
            trigger: actionList,
            start: "top 76%",
            once: true,
          },
        });
      }

      gsap.utils.toArray<HTMLElement>(".report-asset").forEach((asset) => {
        const stripe = asset.querySelector(".report-asset-stripe");
        const content = asset.querySelector(".report-asset-content");
        gsap
          .timeline({
            scrollTrigger: {
              trigger: asset,
              start: "top 84%",
              once: true,
            },
          })
          .to(asset, { autoAlpha: 1, y: 0, duration: 0.34, ease: "power3.out" })
          .to(stripe, { scaleY: 1, duration: 0.4, ease: "power4.out" }, "<")
          .fromTo(
            content,
            { autoAlpha: 0, y: 10 },
            { autoAlpha: 1, y: 0, duration: 0.36, ease: "power3.out" },
            "-=0.16",
          );
      });

      const approvalList = root.querySelector(".report-approval-list");
      if (approvalList && initialApprovals.length) {
        gsap.to(initialApprovals, {
          autoAlpha: 1,
          y: 0,
          stagger: 0.08,
          duration: 0.45,
          ease: "power3.out",
          scrollTrigger: {
            trigger: approvalList,
            start: "top 82%",
            once: true,
          },
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-report-magnetic]").forEach((element) => {
        const move = (event: PointerEvent) => {
          const rect = element.getBoundingClientRect();
          const x = Math.max(
            -8,
            Math.min(8, (event.clientX - rect.left - rect.width / 2) * 0.16),
          );
          const y = Math.max(
            -8,
            Math.min(8, (event.clientY - rect.top - rect.height / 2) * 0.16),
          );
          gsap.to(element, {
            x,
            y,
            duration: 0.24,
            ease: "power3.out",
            overwrite: "auto",
          });
        };
        const leave = () => {
          gsap.to(element, { x: 0, y: 0, duration: 0.32, ease: "power3.out" });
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
  }, [report.score.overall]);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [narrative, status, proofState.status]);

  return (
    <main ref={rootRef} className="overflow-hidden bg-white font-sans text-ink">
      <AddressHeader
        onPublishProof={publishProof}
        proofStatus={proofState.status}
        report={report}
      />
      <HeroScore
        report={report}
        ai={narrative}
        aiFallback={aiFallback}
        formatters={formatters}
        narrativeErrorBodyKey={narrativeErrorBodyKey}
        onGenerate={generateNarrative}
        reduceMotion={prefersReducedMotion}
        status={status}
        streamedSummary={streamedSummary}
        typedSummary={typedSummary}
      />
      <RiskRadarSection report={report} />
      {narrative ? <TopFindings ai={narrative} /> : null}
      {narrative ? (
        <ActionPlan ai={narrative} walletAddress={report.address} chainId={report.chainId} />
      ) : null}
      <AssetsSection formatters={formatters} report={report} />
      <ApprovalWatchlist report={report} />
      <ProofSection
        agentIdentity={agentIdentity}
        copiedProofValue={copiedProofValue}
        onCopyProofValue={copyProofValue}
        onPublishProof={publishProof}
        proofState={proofState}
      />
      <SharePreview report={report} />
    </main>
  );
}

function AddressHeader({
  onPublishProof,
  proofStatus,
  report,
}: Pick<ReportContentProps, "report"> & {
  onPublishProof: () => void;
  proofStatus: ProofStatus;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const [rescanning, startRescan] = useTransition();

  const onRescan = () => {
    startRescan(() => router.refresh());
  };

  return (
    <header className="bg-white px-5 py-6 sm:px-12 lg:px-20 2xl:px-32">
      <div className="mx-auto max-w-7xl border-b border-hairline pb-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <a
              href="/"
              className="report-header-line report-reveal inline-block font-serif text-3xl uppercase tracking-[-0.02em] text-ink outline-none transition-colors hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              {t("brand.name")}
            </a>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="report-header-line report-reveal rounded-full border border-hairline bg-bone px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-slate tabular">
                {truncateMiddle(report.address)}
              </span>
              <span className="report-header-line report-reveal rounded-full bg-cobalt px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-white">
                {chainLabel(report.chainId, t)}
              </span>
              {report.meta.source === "sample" ? (
                <span className="report-header-line report-reveal rounded-full border border-ember/30 bg-ember-soft px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-ink">
                  {t("report.header.sampleData")}
                </span>
              ) : null}
            </div>
          </div>

          <div className="report-header-line report-reveal flex flex-wrap gap-3">
            <LanguageSwitcher />
            <button
              type="button"
              data-report-magnetic
              onClick={onRescan}
              disabled={rescanning}
              className="min-h-12 rounded-card border border-hairline bg-white px-5 font-mono text-xs uppercase tracking-[0.14em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:cursor-wait disabled:opacity-60"
            >
              {rescanning ? t("report.header.rescanning") : t("report.header.rescan")}
            </button>
            <button
              type="button"
              data-report-magnetic
              onClick={onPublishProof}
              disabled={proofStatus === "checking" || proofStatus === "publishing" || proofStatus === "published"}
              className="min-h-12 rounded-card bg-ember px-5 font-mono text-xs uppercase tracking-[0.14em] text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:cursor-wait disabled:opacity-60"
            >
              {proofButtonLabel(proofStatus, t)}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

function HeroScore({
  ai,
  aiFallback,
  formatters,
  narrativeErrorBodyKey,
  onGenerate,
  reduceMotion,
  report,
  status,
  streamedSummary,
  typedSummary,
}: {
  ai: AiReport | null;
  aiFallback: boolean;
  formatters: Formatters;
  narrativeErrorBodyKey: MessageKey | null;
  onGenerate: () => void;
  reduceMotion: boolean;
  report: Report;
  status: NarrativeStatus;
  streamedSummary: string;
  typedSummary: string;
}) {
  const { locale, t } = useLocale();
  const band = bandLabels[locale][report.score.band];

  return (
    <section className="bg-white px-5 pb-16 pt-8 sm:px-12 lg:px-20 lg:pb-24 2xl:px-32">
      <div className="report-hero-card mx-auto max-w-7xl rounded-hero bg-cobalt p-6 text-white sm:p-8 lg:p-12">
        <div className="grid min-w-0 grid-cols-1 gap-10 lg:grid-cols-[minmax(280px,0.8fr)_1fr] lg:items-center">
          <div className="relative mx-auto h-72 w-72 sm:h-80 sm:w-80 lg:mx-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.2"
                strokeWidth="8"
              />
              <circle
                className="report-score-ring"
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeDasharray="100"
                strokeDashoffset="100"
                strokeLinecap="round"
                strokeWidth="8"
                pathLength="100"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="report-score-count font-mono text-[clamp(76px,11vw,148px)] leading-none tracking-[-0.08em] tabular">
                0
              </span>
              <span className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-white/65">
                {t("report.score.label")}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <div className="report-band-label inline-flex rounded-full bg-white px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-cobalt">
              {band} {t("report.score.bandSuffix")}
            </div>
            <h1 className="mt-8 max-w-4xl break-words font-serif text-[clamp(48px,7vw,104px)] leading-[0.92] tracking-[-0.02em] [overflow-wrap:anywhere]">
              {bandSentence(locale, report.score.band, t("report.score.walletReadsAs"))}
            </h1>
            <NarrativeSummary
              ai={ai}
              aiFallback={aiFallback}
              narrativeErrorBodyKey={narrativeErrorBodyKey}
              onGenerate={onGenerate}
              reduceMotion={reduceMotion}
              status={status}
              streamedSummary={streamedSummary}
              typedSummary={typedSummary}
            />
            <div className="mt-9 flex flex-wrap gap-3 font-mono text-xs uppercase tracking-[0.14em] text-white/70">
              <span className="rounded-full border border-white/25 px-4 py-2">
                {report.portfolio.assets.length} {t("report.score.assets")}
              </span>
              <span className="rounded-full border border-white/25 px-4 py-2 tabular">
                {formatters.usd.format(report.portfolio.totalUsd)} {t("report.score.total")}
              </span>
              <span className="rounded-full border border-white/25 px-4 py-2 tabular">
                {report.portfolio.protocolCount} {t("report.score.protocols")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function NarrativeSummary({
  ai,
  aiFallback,
  narrativeErrorBodyKey,
  onGenerate,
  reduceMotion,
  status,
  streamedSummary,
  typedSummary,
}: {
  ai: AiReport | null;
  aiFallback: boolean;
  narrativeErrorBodyKey: MessageKey | null;
  onGenerate: () => void;
  reduceMotion: boolean;
  status: NarrativeStatus;
  streamedSummary: string;
  typedSummary: string;
}) {
  const { locale, t } = useLocale();
  const visibleStream = reduceMotion ? streamedSummary : typedSummary;
  const isTyping = !reduceMotion && streamedSummary.length > typedSummary.length;

  if (ai) {
    const summary = streamedSummary.trim().length > 0 ? visibleStream : ai.summary;

    return (
      <div className="report-reduced-fade mt-7 max-w-3xl min-w-0 opacity-90">
        <p className="break-words text-lg leading-[1.5] text-white/82 [overflow-wrap:anywhere] sm:text-xl">
          {summary}
          {isTyping ? (
            <span className="pulse-typewriter-caret ml-1 inline-block h-5 w-px translate-y-1 bg-white/75 motion-reduce:hidden" aria-hidden="true" />
          ) : null}
        </p>
        {aiFallback ? (
          <p className="mt-4 rounded-full border border-white/20 px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-white/65">
            {t("report.ai.offlineNote")}
          </p>
        ) : null}
      </div>
    );
  }

  if (status === "streaming" && streamedSummary.trim().length > 0) {
    return (
      <div
        className="report-reduced-fade mt-7 max-w-3xl min-w-0 rounded-hero border border-white/20 bg-white/10 p-5 text-white/84 opacity-90"
        role="status"
        aria-live="polite"
      >
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/70">
          {t("report.ai.streamingTitle")}
        </p>
        <p className="sr-only">{t("report.ai.streamingSr")}</p>
        <p className="mt-4 break-words text-lg leading-[1.5] text-white/88 [overflow-wrap:anywhere] sm:text-xl">
          {visibleStream}
          <span className="pulse-typewriter-caret ml-1 inline-block h-5 w-px translate-y-1 bg-white/75 motion-reduce:hidden" aria-hidden="true" />
        </p>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div
        className="report-reduced-fade mt-7 max-w-3xl min-w-0 rounded-hero border border-white/20 bg-white/10 p-5 text-white/84 opacity-90"
        role="status"
        aria-live="polite"
      >
        <HeartbeatLine className="pulse-breathing-line h-12 w-full text-ember-soft" />
        <p className="mt-5 font-mono text-xs uppercase tracking-[0.18em] text-white/70">
          {t("report.ai.loadingTitle")}
        </p>
        <p className="mt-3 break-words text-lg leading-[1.5] text-white/86 [overflow-wrap:anywhere]">
          {t("report.ai.loadingBody")}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {aiLoadingLines[locale].map((line, index) => (
            <span
              key={line}
              className="pulse-loading-line rounded-full border border-white/18 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/64"
              style={{ animationDelay: `${index * 90}ms` }}
            >
              {line}
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="report-reduced-fade mt-7 max-w-3xl min-w-0 rounded-hero border border-white/20 bg-white/10 p-5 opacity-90">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-white/65">
        {status === "error" ? t("report.ai.errorTitle") : t("report.ai.ctaEyebrow")}
      </p>
      <h2 className="mt-4 break-words font-serif text-[clamp(32px,4vw,56px)] leading-none tracking-[-0.02em] text-white [overflow-wrap:anywhere]">
        {status === "error" ? t("report.ai.retry") : t("report.ai.ctaTitle")}
      </h2>
      <p className="mt-4 break-words text-base leading-[1.5] text-white/78 [overflow-wrap:anywhere]">
        {status === "error"
          ? t(narrativeErrorBodyKey ?? "report.ai.errorBody")
          : t("report.ai.ctaBody")}
      </p>
      <button
        type="button"
        onClick={onGenerate}
        data-report-magnetic
        className="mt-6 min-h-12 rounded-card bg-white px-5 font-mono text-xs uppercase tracking-[0.14em] text-cobalt outline-none transition-colors hover:bg-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {status === "error" ? t("report.ai.retry") : t("report.ai.ctaTitle")}
      </button>
    </div>
  );
}

function RiskRadarSection({ report }: Pick<ReportContentProps, "report">) {
  return (
    <section id="report-radar" className="report-radar-section bg-bone px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="report-radar-pin mx-auto max-w-7xl">
        <RiskRadar dimensions={report.score.dimensions} />
      </div>
    </section>
  );
}

function TopFindings({ ai }: { ai: AiReport }) {
  const { locale, t } = useLocale();

  return (
    <section className="bg-white px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="mx-auto max-w-7xl">
        <div className="report-reveal max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
            {t("report.findings.eyebrow")}
          </p>
          <h2 className="mt-5 font-serif text-[clamp(44px,6vw,96px)] leading-[0.96] tracking-[-0.02em] text-ink">
            {t("report.findings.title")}
          </h2>
        </div>

        <div className="report-findings-grid mt-14 grid gap-5 lg:grid-cols-3">
          {ai.findings.slice(0, 3).map((finding, index) => (
            <article
              key={`${finding.title}-${index}`}
              className={`report-finding min-h-[28rem] min-w-0 rounded-hero p-6 sm:p-8 ${
                findingCardClass[index % findingCardClass.length]
              }`}
            >
              <div className="flex items-center justify-between gap-6">
                <span className="font-mono text-xs uppercase tracking-[0.18em] opacity-70">
                  {severityLabels[locale][finding.severity]}
                </span>
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: severityColor[finding.severity] }}
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-14 break-words font-serif text-[clamp(32px,3.8vw,58px)] leading-[0.98] tracking-[-0.02em] [overflow-wrap:anywhere]">
                {finding.title}
              </h3>
              <p className="mt-6 break-words text-base leading-[1.5] opacity-80 [overflow-wrap:anywhere]">
                {finding.body}
              </p>
              {finding.metric ? (
                <div className="mt-8 inline-flex max-w-full flex-wrap rounded-full bg-white/20 px-4 py-3 font-mono text-xs uppercase tracking-[0.14em] tabular backdrop-blur-sm [overflow-wrap:anywhere]">
                  {finding.metric.label}: {finding.metric.value}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ActionCta({
  action,
  walletAddress,
  chainId,
  label,
}: {
  action: AiReport["actions"][number];
  walletAddress: string;
  chainId: number;
  label: string;
}) {
  const cls =
    "inline-flex min-h-12 items-center justify-center rounded-card bg-ember px-5 font-mono text-xs uppercase tracking-[0.14em] text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember";
  const provided = action.cta?.href?.trim();
  if (provided && /^https?:\/\//.test(provided)) {
    return (
      <a href={provided} target="_blank" rel="noreferrer" data-report-magnetic className={cls}>
        {label}
      </a>
    );
  }
  const text = `${action.title} ${action.rationale}`.toLowerCase();
  if (/approv|授权|revoke|撤销|allowance|spend|额度/.test(text)) {
    return (
      <a
        href={`https://revoke.cash/address/${walletAddress}?chainId=${chainId}`}
        target="_blank"
        rel="noreferrer"
        data-report-magnetic
        className={cls}
      >
        {label}
      </a>
    );
  }
  const anchor = /depeg|脱锚|oracle|预言机|watch|监控|alert|price|价格/.test(text)
    ? "#report-radar"
    : "#report-assets";
  return (
    <a href={anchor} data-report-magnetic className={cls}>
      {label}
    </a>
  );
}

function ActionPlan({
  ai,
  walletAddress,
  chainId,
}: {
  ai: AiReport;
  walletAddress: string;
  chainId: number;
}) {
  const { t } = useLocale();

  return (
    <section className="bg-bone px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.72fr_1.28fr]">
        <div className="report-reveal lg:sticky lg:top-10 lg:self-start">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
            {t("report.actions.eyebrow")}
          </p>
          <h2 className="mt-5 font-serif text-[clamp(44px,6vw,92px)] leading-[0.96] tracking-[-0.02em] text-ink">
            {t("report.actions.title")}
          </h2>
        </div>

        <div className="report-action-list space-y-4">
          {ai.actions.map((action, index) => (
            <article
              key={`${action.title}-${index}`}
              className="report-action rounded-hero border border-hairline bg-white p-6 sm:p-8"
            >
              <div className="grid gap-6 sm:grid-cols-[auto_1fr_auto] sm:items-start">
                <span className="font-mono text-4xl leading-none text-ember tabular">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="break-words font-serif text-[clamp(28px,3vw,44px)] leading-none tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">
                    {action.title}
                  </h3>
                  <p className="mt-4 break-words text-base leading-[1.5] text-char [overflow-wrap:anywhere]">
                    {action.rationale}
                  </p>
                </div>
                <ActionCta
                  action={action}
                  walletAddress={walletAddress}
                  chainId={chainId}
                  label={action.cta?.label ?? t("report.actions.defaultCta")}
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AssetsSection({ formatters, report }: { formatters: Formatters; report: Report }) {
  const { locale, t } = useLocale();

  return (
    <section id="report-assets" className="bg-white px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="mx-auto max-w-7xl">
        <div className="report-reveal flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
              {t("report.assets.eyebrow")}
            </p>
            <h2 className="mt-5 font-serif text-[clamp(44px,6vw,92px)] leading-[0.96] tracking-[-0.02em] text-ink">
              {t("report.assets.title")}
            </h2>
          </div>
          <p className="max-w-xl text-lg leading-[1.5] text-char">
            {t("report.assets.body")}
          </p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {report.portfolio.assets.map((asset) => (
            <article
              key={`${asset.address}-${asset.symbol}`}
              className="report-asset relative overflow-hidden rounded-hero border border-hairline bg-white p-6 transition-shadow duration-200 hover:shadow-[0_12px_32px_rgba(10,10,10,0.08)]"
            >
              <span
                className="report-asset-stripe absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: categoryColor[asset.category] }}
                aria-hidden="true"
              />
              <div className="report-asset-content">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-mono text-3xl leading-none tracking-[-0.04em] text-ink tabular">
                      {asset.symbol}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.35] text-slate">
                      {asset.name}
                    </p>
                  </div>
                  <span className="rounded-full bg-bone px-3 py-2 font-mono text-[10px] uppercase tracking-[0.13em] text-slate">
                    {assetCategoryLabels[locale][asset.category]}
                  </span>
                </div>
                <div className="mt-10 border-t border-hairline pt-5">
                  <span className="block font-mono text-2xl leading-none text-ink tabular">
                    {formatters.amount.format(asset.amount)}
                  </span>
                  <span className="mt-2 block font-mono text-sm uppercase tracking-[0.12em] text-slate tabular">
                    {formatters.usd.format(asset.usdValue)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ApprovalWatchlist({ report }: Pick<ReportContentProps, "report">) {
  const { locale, t } = useLocale();

  return (
    <section className="bg-bone px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="mx-auto max-w-7xl">
        <div className="report-reveal grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-crimson">
              {t("report.approvals.eyebrow")}
            </p>
            <h2 className="mt-5 font-serif text-[clamp(44px,6vw,92px)] leading-[0.96] tracking-[-0.02em] text-ink">
              {t("report.approvals.title")}
            </h2>
          </div>
          <p className="max-w-2xl text-lg leading-[1.5] text-char">
            {t("report.approvals.body")}
          </p>
        </div>

        <div className="report-approval-list mt-12 overflow-hidden rounded-hero border border-hairline bg-white">
          {report.portfolio.approvals.map((approval, index) => (
            <div
              key={`${approval.tokenAddress}-${approval.spender}`}
              className={`report-approval grid gap-4 p-5 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:p-6 ${
                index === 0 ? "" : "border-t border-hairline"
              }`}
            >
              <span
                className="mt-1 h-3 w-3 rounded-full sm:mt-0"
                style={{ backgroundColor: severityColor[approval.severity] }}
                aria-label={`${severityLabels[locale][approval.severity]} ${t("radar.risk")}`}
              />
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm uppercase tracking-[0.14em] text-ink tabular">
                    {approval.token}
                  </span>
                  {approval.isUnlimited ? (
                    <span className="rounded-full bg-crimson px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white">
                      {t("report.approvals.unlimited")}
                    </span>
                  ) : null}
                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-slate tabular">
                    {approval.ageDays ?? 0} {t("report.approvals.days")}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-[1.45] text-char">
                  {approval.spenderLabel ?? t("report.approvals.unknownSpender")} /{" "}
                  <span className="font-mono tabular">
                    {truncateMiddle(approval.spender)}
                  </span>
                </p>
              </div>
              <a
                href={`https://revoke.cash/address/${report.address}?chainId=${report.chainId}`}
                target="_blank"
                rel="noreferrer"
                className="justify-self-start font-mono text-xs uppercase tracking-[0.14em] text-crimson underline decoration-crimson/30 underline-offset-4 outline-none transition-colors hover:text-wine focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember sm:justify-self-end"
              >
                {t("report.approvals.revoke")}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProofSection({
  agentIdentity,
  copiedProofValue,
  onCopyProofValue,
  onPublishProof,
  proofState,
}: {
  agentIdentity: AgentIdentityConfig | null;
  copiedProofValue: string | null;
  onCopyProofValue: (value: string) => void;
  onPublishProof: () => void;
  proofState: ProofState;
}) {
  const { locale, t } = useLocale();
  const proof = proofState.proof;
  const explorer = proof ? explorerHref(proof.explorer, proof.txHash) : null;
  const timestamp = proof
    ? new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(proof.publishedAt))
    : "";

  return (
    <section className="bg-white px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="report-reveal mx-auto grid max-w-7xl grid-cols-1 overflow-hidden rounded-hero bg-bone lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0 p-7 sm:p-10 lg:p-14">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
            {t("report.proof.eyebrow")}
          </p>
          <h2 className="mt-5 max-w-3xl break-words font-serif text-[clamp(44px,6vw,92px)] leading-[0.95] tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">
            {t("report.proof.title")}
          </h2>
          <p className="mt-6 max-w-2xl break-words text-lg leading-[1.5] text-char [overflow-wrap:anywhere]">
            {t("report.proof.body")}
          </p>
        </div>
        <div className="min-w-0 border-t border-hairline p-7 sm:p-10 lg:border-l lg:border-t-0 lg:p-14">
          {proofState.status === "checking" || proofState.status === "publishing" ? (
            <div className="flex h-full min-w-0 flex-col justify-center gap-5" role="status" aria-live="polite">
              <HeartbeatLine className="pulse-breathing-line h-12 w-full text-ember" />
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
                {proofState.status === "publishing" ? t("report.proof.publishingBody") : t("report.proof.checkingBody")}
              </p>
            </div>
          ) : proof ? (
            <div className="flex h-full min-w-0 flex-col gap-7">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex rounded-full bg-forest px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-white">
                  {t("report.proof.published")}
                </span>
                <span className="rounded-full border border-hairline bg-white px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-slate tabular">
                  {proof.network} / {proof.chainId}
                </span>
              </div>
              <AgentIdentityBadge agentIdentity={agentIdentity} />
              <dl className="min-w-0 space-y-3">
                <ProofValueRow
                  copied={copiedProofValue === proof.txHash}
                  copyLabel={t("report.proof.copy")}
                  copiedLabel={t("report.proof.copied")}
                  fullValue={proof.txHash}
                  label={t("report.proof.txHash")}
                  unavailableLabel={t("report.proof.unavailable")}
                  value={proof.txHash ? truncateMiddle(proof.txHash, 10, 8) : null}
                  onCopy={onCopyProofValue}
                />
                <ProofValueRow
                  copied={copiedProofValue === proof.contractAddress}
                  copyLabel={t("report.proof.copy")}
                  copiedLabel={t("report.proof.copied")}
                  fullValue={proof.contractAddress}
                  label={t("report.proof.contractAddress")}
                  unavailableLabel={t("report.proof.unavailable")}
                  value={proof.contractAddress ? truncateMiddle(proof.contractAddress, 6, 4) : null}
                  onCopy={onCopyProofValue}
                />
                <ProofValueRow
                  label={t("report.proof.score")}
                  value={proof.score === null ? null : String(Math.round(proof.score))}
                  unavailableLabel={t("report.proof.unavailable")}
                />
                <ProofValueRow
                  label={t("report.proof.timestamp")}
                  value={timestamp}
                  unavailableLabel={t("report.proof.unavailable")}
                />
                <ProofValueRow
                  copied={copiedProofValue === proof.reportHash}
                  copyLabel={t("report.proof.copy")}
                  copiedLabel={t("report.proof.copied")}
                  fullValue={proof.reportHash}
                  label={t("report.proof.reportHash")}
                  unavailableLabel={t("report.proof.unavailable")}
                  value={truncateMiddle(proof.reportHash, 10, 8)}
                  onCopy={onCopyProofValue}
                />
                <ProofValueRow
                  copied={copiedProofValue === proof.portfolioHash}
                  copyLabel={t("report.proof.copy")}
                  copiedLabel={t("report.proof.copied")}
                  fullValue={proof.portfolioHash}
                  label={t("report.proof.portfolioHash")}
                  unavailableLabel={t("report.proof.unavailable")}
                  value={truncateMiddle(proof.portfolioHash, 10, 8)}
                  onCopy={onCopyProofValue}
                />
              </dl>
              {explorer ? (
                <a
                  href={explorer}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-12 items-center self-start rounded-card border border-hairline bg-white px-5 font-mono text-xs uppercase tracking-[0.14em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
                >
                  {t("report.proof.openExplorer")}
                </a>
              ) : null}
            </div>
          ) : (
            <div className="flex h-full min-w-0 flex-col justify-between gap-10">
              <div>
                <span className="inline-flex rounded-full bg-ember-soft px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-ink">
                  {t("report.proof.unpublished")}
                </span>
                <p className="mt-5 break-words font-mono text-sm uppercase tracking-[0.14em] text-slate [overflow-wrap:anywhere]">
                  {t("report.proof.noTx")}
                </p>
                {proofState.status === "error" ? (
                  <p className="mt-4 break-words font-mono text-xs uppercase tracking-[0.12em] text-crimson [overflow-wrap:anywhere]" role="status" aria-live="polite">
                    {t("report.proof.error")}
                  </p>
                ) : null}
                <AgentIdentityBadge agentIdentity={agentIdentity} className="mt-7" />
              </div>
              <button
                type="button"
                data-report-magnetic
                onClick={onPublishProof}
                className="min-h-14 rounded-card bg-ember px-8 font-mono text-xs uppercase tracking-[0.14em] text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
              >
                {proofButtonLabel(proofState.status, t)}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function ProofValueRow({
  copied = false,
  copiedLabel = "",
  copyLabel = "",
  fullValue = null,
  label,
  onCopy,
  unavailableLabel,
  value,
}: {
  copied?: boolean;
  copiedLabel?: string;
  copyLabel?: string;
  fullValue?: string | null;
  label: string;
  onCopy?: (value: string) => void;
  unavailableLabel: string;
  value: string | null;
}) {
  return (
    <div className="grid min-w-0 gap-2 border-t border-hairline pt-3 sm:grid-cols-[0.42fr_minmax(0,0.58fr)] sm:items-center">
      <dt className="font-mono text-xs uppercase tracking-[0.13em] text-slate">
        {label}
      </dt>
      <dd className="flex min-w-0 flex-wrap items-center gap-2 font-mono text-sm text-ink tabular">
        <span className="min-w-0 break-words [overflow-wrap:anywhere]">
          {value ?? unavailableLabel}
        </span>
        {fullValue && onCopy ? (
          <button
            type="button"
            onClick={() => onCopy(fullValue)}
            className="min-h-9 rounded-full border border-hairline bg-white px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-slate outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
          >
            {copied ? copiedLabel : copyLabel}
          </button>
        ) : null}
      </dd>
    </div>
  );
}

function SharePreview({ report }: Pick<ReportContentProps, "report">) {
  const { locale, t } = useLocale();

  return (
    <section className="bg-bone px-5 py-20 sm:px-12 lg:px-20 lg:py-28 2xl:px-32">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
        <div className="report-reveal">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
            {t("report.share.eyebrow")}
          </p>
          <h2 className="mt-5 font-serif text-[clamp(44px,6vw,92px)] leading-[0.96] tracking-[-0.02em] text-ink">
            {t("report.share.title")}
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-[1.5] text-char">
            {t("report.share.body")}
          </p>
        </div>

        <div className="report-reveal rounded-[32px] border border-hairline bg-white p-4 shadow-[0_28px_90px_rgba(10,10,10,0.08)]">
          <article className="group rounded-hero bg-bone p-7 transition-transform duration-300 ease-out hover:-rotate-1 hover:scale-[1.01] sm:p-10">
            <div className="flex items-start justify-between gap-8">
              <div>
                <p className="font-serif text-4xl uppercase tracking-[-0.02em] text-ink">
                  {t("brand.name")}
                </p>
                <p className="mt-3 font-mono text-xs uppercase tracking-[0.14em] text-slate tabular">
                  {truncateMiddle(report.address)}
                </p>
              </div>
              <span className={`rounded-full px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] ${bandTone[report.score.band]}`}>
                {bandLabels[locale][report.score.band]}
              </span>
            </div>

            <div className="mt-16 grid gap-8 sm:grid-cols-[auto_1fr] sm:items-end">
              <div>
                <span className="block font-mono text-[clamp(80px,12vw,150px)] leading-none tracking-[-0.08em] text-ink tabular">
                  {Math.round(report.score.overall)}
                </span>
                <span className="mt-2 block font-mono text-xs uppercase tracking-[0.16em] text-slate">
                  {t("report.share.healthScore")}
                </span>
              </div>
              <HeartbeatLine className="h-16 w-full text-ember" />
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
