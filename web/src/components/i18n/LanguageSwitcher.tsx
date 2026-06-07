"use client";

import { useLocale } from "@/components/i18n/LocaleProvider";

function GlobeIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18" />
      <path d="M12 3a13.5 13.5 0 0 0 0 18" />
    </svg>
  );
}

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale, t, pending } = useLocale();
  const nextLocale = locale === "en" ? "zh" : "en";
  const label = locale === "en" ? "EN" : "简体中文";

  return (
    <button
      type="button"
      onClick={() => setLocale(nextLocale)}
      disabled={pending}
      aria-label={nextLocale === "en" ? t("locale.switchToEn") : t("locale.switchToZh")}
      className={`group inline-flex min-h-12 items-center gap-2 rounded-card border border-hairline bg-white px-4 font-mono text-xs uppercase tracking-[0.14em] text-ink outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      <GlobeIcon />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
