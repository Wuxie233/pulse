"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import {
  defaultAiSettings,
  type AiSettings,
  useAiSettings,
} from "@/lib/settings/aiSettings";

type AiSettingsCardProps = {
  onClose: () => void;
};

function CloseIcon() {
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
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function AiSettingsCard({ onClose }: AiSettingsCardProps) {
  const { t } = useLocale();
  const { settings, update } = useAiSettings();
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setEntered(true));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const updateDraft = (next: Partial<AiSettings>) => {
    setDraft((current) => ({ ...current, ...next }));
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    update({
      enabled: draft.enabled,
      baseURL: draft.baseURL.trim(),
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim(),
      allowServerFallback: draft.allowServerFallback,
    });
    onClose();
  };

  const reset = () => {
    update(defaultAiSettings);
    setDraft(defaultAiSettings);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/28 px-5 py-6 backdrop-blur-sm sm:items-center sm:px-8"
      onPointerDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pulse-ai-settings-title"
        aria-describedby="pulse-ai-settings-note"
        onPointerDown={(event) => event.stopPropagation()}
        className={`w-full max-w-2xl rounded-hero border border-hairline bg-white p-5 text-ink shadow-2xl shadow-ink/10 transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-opacity sm:p-6 lg:p-8 ${
          entered
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-5 scale-[0.98] opacity-0 motion-reduce:translate-y-0 motion-reduce:scale-100"
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline pb-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
              {t("settings.ai.eyebrow")}
            </p>
            <h2
              id="pulse-ai-settings-title"
              className="mt-3 font-serif text-[clamp(32px,4vw,52px)] leading-none tracking-[-0.02em] text-ink"
            >
              {t("settings.ai.title")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("settings.ai.close")}
            className="inline-flex min-h-11 items-center justify-center rounded-card border border-hairline bg-white px-4 text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
          >
            <CloseIcon />
          </button>
        </div>

        <form className="mt-6 grid gap-5" onSubmit={save}>
          <label className="flex items-start justify-between gap-4 rounded-hero border border-hairline bg-bone p-4 sm:p-5">
            <span>
              <span className="block font-mono text-xs uppercase tracking-[0.16em] text-ink">
                {t("settings.ai.enabledLabel")}
              </span>
              <span className="mt-2 block text-sm leading-[1.5] text-slate">
                {t("settings.ai.enabledHelp")}
              </span>
            </span>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(event) => updateDraft({ enabled: event.target.checked })}
              className="mt-1 h-5 w-5 flex-none accent-ember"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("settings.ai.baseURL")}
            </span>
            <input
              type="url"
              value={draft.baseURL}
              onChange={(event) => updateDraft({ baseURL: event.target.value })}
              placeholder="https://gateway.example.com/v1"
              className="mt-3 min-h-12 w-full rounded-card border border-hairline bg-bone px-4 font-mono text-sm text-ink outline-none transition-colors placeholder:text-mist hover:border-ember/60 focus:border-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember tabular"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("settings.ai.apiKey")}
            </span>
            <input
              type="password"
              value={draft.apiKey}
              onChange={(event) => updateDraft({ apiKey: event.target.value })}
              autoComplete="off"
              className="mt-3 min-h-12 w-full rounded-card border border-hairline bg-bone px-4 font-mono text-sm text-ink outline-none transition-colors placeholder:text-mist hover:border-ember/60 focus:border-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember tabular"
            />
          </label>

          <label className="block">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-slate">
              {t("settings.ai.model")}
            </span>
            <input
              type="text"
              value={draft.model}
              onChange={(event) => updateDraft({ model: event.target.value })}
              placeholder="gpt-5.5"
              className="mt-3 min-h-12 w-full rounded-card border border-hairline bg-bone px-4 font-mono text-sm text-ink outline-none transition-colors placeholder:text-mist hover:border-ember/60 focus:border-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember tabular"
            />
          </label>

          <label className="flex items-start gap-3 rounded-card border border-hairline bg-white p-4">
            <input
              type="checkbox"
              checked={draft.allowServerFallback}
              onChange={(event) =>
                updateDraft({ allowServerFallback: event.target.checked })
              }
              className="mt-1 h-5 w-5 flex-none accent-ember"
            />
            <span className="text-sm leading-[1.5] text-char">
              {t("settings.ai.serverFallback")}
            </span>
          </label>

          <p
            id="pulse-ai-settings-note"
            className="rounded-card border border-ember/25 bg-ember-soft px-4 py-3 text-sm leading-[1.5] text-char"
          >
            {t("settings.ai.securityNote")}
          </p>

          <div className="flex flex-col-reverse gap-3 border-t border-hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={reset}
              className="min-h-12 rounded-card border border-hairline bg-white px-5 font-mono text-xs uppercase tracking-[0.14em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              {t("settings.ai.reset")}
            </button>
            <button
              type="submit"
              className="min-h-12 rounded-card bg-ember px-6 font-mono text-xs uppercase tracking-[0.14em] text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              {t("settings.ai.save")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
