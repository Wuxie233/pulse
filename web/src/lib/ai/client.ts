import OpenAI from "openai";

const DEFAULT_MODEL = "gpt-5.5";
const DEFAULT_TIMEOUT_MS = 20_000;

if (typeof window !== "undefined") {
  throw new Error("Pulse AI client can only run on the server");
}

export type AiGatewayOverride = {
  baseURL?: string;
  apiKey?: string;
  model?: string;
};

export function getNarrativeModel(override?: string): string {
  return override?.trim() || process.env.PULSE_AI_MODEL?.trim() || DEFAULT_MODEL;
}

export function createPulseAiClient(override?: AiGatewayOverride): OpenAI | null {
  const baseURL = override?.baseURL?.trim() || process.env.PULSE_AI_BASE_URL?.trim();
  const apiKey = override?.apiKey?.trim() || process.env.PULSE_AI_API_KEY?.trim();

  if (!baseURL || !apiKey) return null;

  return new OpenAI({
    baseURL,
    apiKey,
    timeout: DEFAULT_TIMEOUT_MS,
    maxRetries: 0,
  });
}
