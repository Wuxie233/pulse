"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { AgentIdentityConfig } from "@/lib/chain/agentIdentityTypes";

type AgentIdentityBadgeProps = {
  agentIdentity: AgentIdentityConfig | null;
  className?: string;
};

function truncateMiddle(value: string, start = 6, end = 4) {
  if (value.length <= start + end) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

function VerifiedMark() {
  return (
    <svg
      className="h-10 w-10 flex-none text-ember"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M13.5 20.5L17.8 24.7L27.5 15.4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AgentIdentityBadge({
  agentIdentity,
  className = "",
}: AgentIdentityBadgeProps) {
  const { t } = useLocale();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setRevealed(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  if (!agentIdentity) return null;

  return (
    <aside
      className={`rounded-hero border border-ember/25 bg-white p-5 shadow-[0_18px_52px_rgba(255,92,40,0.12)] transition-[opacity,transform] duration-[520ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:duration-200 motion-reduce:transition-opacity ${
        revealed
          ? "translate-y-0 rotate-0 scale-100 opacity-100"
          : "translate-y-3 -rotate-1 scale-[0.98] opacity-0 motion-reduce:translate-y-0 motion-reduce:rotate-0 motion-reduce:scale-100"
      } ${className}`}
      aria-label={t("agentIdentity.eyebrow")}
    >
      <div className="flex min-w-0 items-start gap-4">
        <VerifiedMark />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ember">
            {t("agentIdentity.eyebrow")}
          </p>
          <h3 className="mt-2 font-serif text-[clamp(26px,3vw,38px)] leading-none tracking-[-0.02em] text-ink">
            {t("agentIdentity.name")}
          </h3>
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.14em] text-char tabular">
            {t("agentIdentity.subtitle", { agentId: agentIdentity.agentId })}
          </p>
          <p className="mt-3 break-words font-mono text-[11px] uppercase tracking-[0.12em] text-slate [overflow-wrap:anywhere] tabular">
            {t("agentIdentity.registry", { registryId: agentIdentity.registryId })}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
        <span className="rounded-full bg-bone px-3 py-2 font-mono text-[10px] uppercase tracking-[0.13em] text-slate tabular">
          {t("agentIdentity.chain", { chainId: agentIdentity.chainId })}
        </span>
        <span
          className="rounded-full border border-hairline bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-[0.13em] text-slate tabular"
          title={agentIdentity.address}
        >
          {truncateMiddle(agentIdentity.address)}
        </span>
        <a
          href={agentIdentity.contractUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-hairline bg-white px-3 py-2 font-mono text-[10px] uppercase tracking-[0.13em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          {t("agentIdentity.contract")}
        </a>
        <a
          href={agentIdentity.tokenUrl}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-ember px-3 py-2 font-mono text-[10px] uppercase tracking-[0.13em] text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          {t("agentIdentity.registration")}
        </a>
      </div>
    </aside>
  );
}
