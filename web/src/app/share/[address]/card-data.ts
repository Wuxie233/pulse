import { buildBaseReport } from "@/lib/report/build";
import { DEMO_WALLETS, getDemoReport } from "@/lib/report/registry";
import { addressSchema, type Report } from "@/lib/report/schema";

export const SITE_URL = "https://pulse.wuxie233.com";

export function safeDecodeAddress(address: string) {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
}

function isDemoWallet(address: string) {
  const key = address.toLowerCase();
  return DEMO_WALLETS.some((wallet) => wallet.address.toLowerCase() === key);
}

export function truncateAddress(value: string, start = 6, end = 4) {
  if (value.length <= start + end) return value;
  return `${value.slice(0, start)}...${value.slice(-end)}`;
}

export function cardImagePath(address: string) {
  return `/share/${encodeURIComponent(address)}/opengraph-image`;
}

export function sharePath(address: string) {
  return `/share/${encodeURIComponent(address)}`;
}

export async function resolveShareReport(address: string): Promise<Report> {
  if (isDemoWallet(address)) return getDemoReport(address);

  const valid = addressSchema.safeParse(address);
  if (!valid.success) return getDemoReport(address);

  try {
    return await buildBaseReport(valid.data);
  } catch {
    return getDemoReport(valid.data);
  }
}
