import type { Address } from "viem";

import type { MantleToken } from "@/lib/data/tokens";

type LlamaPriceResponse = {
  coins?: Record<string, { price?: number }>;
};

/**
 * USD prices for Mantle tokens.
 *
 * DeFiLlama does NOT index these tokens by `mantle:{address}` (verified: it
 * returns empty). It DOES resolve CoinGecko ids via `coingecko:{id}`, which is
 * a keyless, resilient source. So each token carries a `coingeckoId` and we
 * price through that, with a per-token `priceFallbackUsd` whenever the id is
 * missing or the request fails. A pricing outage never throws.
 */
export async function getUsdPrices(
  tokens: readonly MantleToken[],
): Promise<Map<Address, number>> {
  const prices = new Map<Address, number>();
  // Seed every token with its fallback so the map is always complete.
  for (const token of tokens) {
    prices.set(token.address, token.priceFallbackUsd);
  }

  const withId = tokens.filter(
    (t): t is MantleToken & { coingeckoId: string } => t.coingeckoId != null,
  );
  if (withId.length === 0) return prices;

  const uniqueIds = [...new Set(withId.map((t) => t.coingeckoId))];
  const query = uniqueIds.map((id) => `coingecko:${id}`).join(",");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    const response = await fetch(
      `https://coins.llama.fi/prices/current/${query}`,
      { signal: controller.signal, next: { revalidate: 60 } },
    );
    clearTimeout(timer);
    if (!response.ok) return prices;

    const payload = (await response.json()) as LlamaPriceResponse;
    const coins = payload.coins ?? {};

    for (const token of withId) {
      const entry = coins[`coingecko:${token.coingeckoId}`];
      const price = entry?.price;
      if (typeof price === "number" && Number.isFinite(price) && price > 0) {
        prices.set(token.address, price);
      }
    }
  } catch {
    // network/timeout: fallbacks already seeded
  }

  return prices;
}
