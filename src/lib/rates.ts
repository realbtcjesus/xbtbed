import "server-only";
import type { CurrencyCode } from "./money";

/**
 * USD value of 1 BTC and 1 XBT, used for the search price filter and "about $X" hints.
 * Phase 1 reads them from settings (BTC_USD_RATE, XBT_USD_RATE).
 * A live price feed replaces this in Phase 3, before any crypto checkout exists.
 */
export function getUsdRates(): Partial<Record<CurrencyCode, number>> {
  const rates: Partial<Record<CurrencyCode, number>> = { USD: 1 };
  const btc = Number(process.env.BTC_USD_RATE);
  const xbt = Number(process.env.XBT_USD_RATE);
  if (Number.isFinite(btc) && btc > 0) rates.BTC = btc;
  if (Number.isFinite(xbt) && xbt > 0) rates.XBT = xbt;
  return rates;
}

/** Converts an amount in smallest units to US cents, or null if no rate is known. */
export function toUsdCents(amount: number, currency: CurrencyCode): number | null {
  if (currency === "USD") return amount;
  const rate = getUsdRates()[currency];
  if (!rate) return null;
  return Math.round((amount / 1e8) * rate * 100);
}
