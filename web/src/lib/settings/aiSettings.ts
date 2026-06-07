"use client";

import { useCallback, useEffect, useState } from "react";

export type AiSettings = {
  enabled: boolean;
  baseURL: string;
  apiKey: string;
  model: string;
  allowServerFallback: boolean;
};

const STORAGE_KEY = "pulse_ai_settings";
const CHANGE_EVENT = "pulse-ai-settings-change";

export const defaultAiSettings: AiSettings = {
  enabled: false,
  baseURL: "",
  apiKey: "",
  model: "",
  allowServerFallback: false,
};

export function readAiSettings(): AiSettings {
  if (typeof window === "undefined") return defaultAiSettings;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultAiSettings;
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return {
      enabled: Boolean(parsed.enabled),
      baseURL: typeof parsed.baseURL === "string" ? parsed.baseURL : "",
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model: typeof parsed.model === "string" ? parsed.model : "",
      allowServerFallback: Boolean(parsed.allowServerFallback),
    };
  } catch {
    return defaultAiSettings;
  }
}

export function writeAiSettings(settings: AiSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function isCustomGatewayActive(settings: AiSettings): boolean {
  return (
    settings.enabled &&
    settings.baseURL.trim().length > 0 &&
    settings.apiKey.trim().length > 0
  );
}

export function useAiSettings() {
  const [settings, setSettings] = useState<AiSettings>(defaultAiSettings);

  useEffect(() => {
    setSettings(readAiSettings());
    const onChange = () => setSettings(readAiSettings());
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const update = useCallback((next: AiSettings) => {
    writeAiSettings(next);
    setSettings(next);
  }, []);

  return { settings, update };
}
