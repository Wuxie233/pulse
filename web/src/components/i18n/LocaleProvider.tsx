"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/report/schema";
import {
  defaultLocale,
  messages,
  normalizeLocale,
  type MessageKey,
} from "@/lib/i18n/messages";

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  pending: boolean;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  initialLocale = defaultLocale,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(normalizeLocale(initialLocale));
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setLocaleState(normalizeLocale(initialLocale));
  }, [initialLocale]);

  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => {
      const template = messages[locale][key] ?? messages.en[key];
      if (!params) return template;
      return Object.entries(params).reduce(
        (value, [name, replacement]) =>
          value.replaceAll(`{${name}}`, String(replacement)),
        template,
      );
    },
    [locale],
  );

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      const safeLocale = normalizeLocale(nextLocale);
      document.cookie = `pulse_lang=${safeLocale}; path=/; max-age=31536000; SameSite=Lax`;
      setLocaleState(safeLocale);
      startTransition(() => {
        router.refresh();
      });
    },
    [router],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t, pending }),
    [locale, pending, setLocale, t],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return context;
}
