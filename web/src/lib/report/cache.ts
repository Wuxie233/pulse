/**
 * Redis cache for scan reports. Best-effort: if Redis is unavailable, the
 * cache silently no-ops and scans still work (just uncached). Server-only.
 */
import "server-only";
import Redis from "ioredis";
import type { Locale, Report } from "@/lib/report/schema";

const TTL_SECONDS = 3_600; // 1h, matches architecture.md

let client: Redis | null = null;
let disabled = false;

function getRedis(): Redis | null {
  if (disabled) return null;
  if (client) return client;
  const url = process.env.PULSE_REDIS_URL?.trim();
  if (!url) {
    disabled = true;
    return null;
  }
  try {
    client = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: false,
    });
    client.on("error", () => {
      // swallow; cache is best-effort
    });
    return client;
  } catch {
    disabled = true;
    return null;
  }
}

function keyFor(address: string, locale: Locale): string {
  return `pulse:scan:${locale}:${address.toLowerCase()}`;
}

function baseKeyFor(address: string): string {
  return `pulse:base:${address.toLowerCase()}`;
}

export async function getCachedBaseReport(
  address: string,
): Promise<Report | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const raw = await redis.get(baseKeyFor(address));
    return raw ? (JSON.parse(raw) as Report) : null;
  } catch {
    return null;
  }
}

export async function setCachedBaseReport(
  address: string,
  report: Report,
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(
      baseKeyFor(address),
      JSON.stringify(report),
      "EX",
      TTL_SECONDS,
    );
  } catch {
    // best-effort
  }
}

export async function getCachedReport(
  address: string,
  locale: Locale,
): Promise<Report | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const raw = await redis.get(keyFor(address, locale));
    return raw ? (JSON.parse(raw) as Report) : null;
  } catch {
    return null;
  }
}

export async function setCachedReport(
  address: string,
  locale: Locale,
  report: Report,
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(
      keyFor(address, locale),
      JSON.stringify(report),
      "EX",
      TTL_SECONDS,
    );
  } catch {
    // best-effort
  }
}
