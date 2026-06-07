"use client";

import { useState } from "react";
import { AiSettingsCard } from "@/components/common/AiSettingsCard";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { isCustomGatewayActive, useAiSettings } from "@/lib/settings/aiSettings";

type SiteHeaderProps = {
  active?: "scan" | "pretrade";
  scanHref?: string;
};

const basePill =
  "inline-flex min-h-11 items-center rounded-card border px-4 py-2 outline-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember";

function pillClass(isActive: boolean) {
  return isActive
    ? `${basePill} border-ember bg-ember-soft text-ember`
    : `${basePill} border-hairline bg-white text-slate hover:border-ember hover:text-ember`;
}

function GearIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.7 3.4 10.2 2h3.6l.5 1.4a1.7 1.7 0 0 0 2.1 1l1.4-.5 2.5 2.5-.5 1.4a1.7 1.7 0 0 0 1 2.1l1.4.5V14l-1.4.5a1.7 1.7 0 0 0-1 2.1l.5 1.4-2.5 2.5-1.4-.5a1.7 1.7 0 0 0-2.1 1l-.5 1.4h-3.6L9.7 21a1.7 1.7 0 0 0-2.1-1l-1.4.5-2.5-2.5.5-1.4a1.7 1.7 0 0 0-1-2.1L1.8 14v-3.6l1.4-.5a1.7 1.7 0 0 0 1-2.1l-.5-1.4 2.5-2.5 1.4.5a1.7 1.7 0 0 0 2.1-1Z" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  );
}

export function SiteHeader({ active, scanHref = "/" }: SiteHeaderProps) {
  const { t } = useLocale();
  const { settings } = useAiSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const customGatewayActive = isCustomGatewayActive(settings);

  return (
    <header className="relative z-40 border-b border-hairline pb-5">
      <div className="flex items-center justify-between gap-4">
        <a
          href={scanHref}
          className="font-serif text-2xl uppercase tracking-[-0.02em] text-ink outline-none transition-colors hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        >
          {t("brand.name")}
        </a>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={t("settings.ai.open")}
            aria-expanded={settingsOpen}
            className="relative inline-flex min-h-12 items-center justify-center gap-2 rounded-card border border-ember bg-ember px-4 font-mono text-xs uppercase tracking-[0.14em] text-white shadow-sm shadow-ember/20 outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
          >
            <GearIcon />
            <span>{t("settings.ai.shortLabel")}</span>
            {customGatewayActive ? (
              <span
                className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-white ring-2 ring-ember"
                aria-hidden="true"
              />
            ) : null}
          </button>
        </div>
      </div>
      <nav className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] sm:gap-3">
        <a href={scanHref} className={pillClass(active === "scan")}>
          {t("pretrade.header.scan")}
        </a>
        <a href="/pre-trade" className={pillClass(active === "pretrade")}>
          {t("pretrade.hero.eyebrow")}
        </a>
      </nav>
      {settingsOpen ? <AiSettingsCard onClose={() => setSettingsOpen(false)} /> : null}
    </header>
  );
}
