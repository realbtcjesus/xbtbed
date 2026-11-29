// Money helpers. Amounts are whole numbers in each currency's smallest unit:
// USD cents, BTC satoshis, XBT satoshis.

export const CURRENCIES = ["USD", "BTC", "XBT"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export const DECIMALS: Record<CurrencyCode, number> = { USD: 2, BTC: 8, XBT: 8 };

export const CURRENCY_LABEL: Record<CurrencyCode, string> = {
  USD: "US dollars",
  BTC: "Bitcoin (BTC)",
  XBT: "Bitcoin BLAKE2b (XBT)",
};

/** Turns "12.5" into 1250 for USD, or "0.0015" into 150000 for BTC. Returns null if invalid. */
export function parseAmount(input: string, currency: CurrencyCode): number | null {
  const text = input.trim().replace(/[$,\s]/g, "");
  if (text === "") return null;
  const decimals = DECIMALS[currency];
  const match = new RegExp(`^(\\d+)(?:\\.(\\d{0,${decimals}}))?$`).exec(text);
  if (!match) return null;
  const whole = match[1];
  const frac = (match[2] ?? "").padEnd(decimals, "0");
  const value = Number(whole) * 10 ** decimals + Number(frac || "0");
  return Number.isSafeInteger(value) ? value : null;
}

/** Turns 1250 (USD) into "12.50", or 150000 (BTC) into "0.0015" (for form inputs). */
export function toDecimalString(amount: number, currency: CurrencyCode): string {
  const decimals = DECIMALS[currency];
  const negative = amount < 0;
  const abs = Math.abs(Math.round(amount));
  const whole = Math.floor(abs / 10 ** decimals);
  let frac = String(abs % 10 ** decimals).padStart(decimals, "0");
  if (currency !== "USD") frac = frac.replace(/0+$/, "");
  const body = frac ? `${whole}.${frac}` : String(whole);
  return negative ? `-${body}` : body;
}

/** Display format: "$1,250" / "$12.50" / "0.0015 BTC" / "0.0015 XBT". */
export function formatMoney(amount: number, currency: CurrencyCode, opts: { exact?: boolean } = {}): string {
  if (currency === "USD") {
    const dollars = amount / 100;
    const hasCents = amount % 100 !== 0;
    return dollars.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: hasCents || opts.exact ? 2 : 0,
      maximumFractionDigits: 2,
    });
  }
  const text = toDecimalString(amount, currency);
  const [whole, frac] = text.split(".");
  const wholeWithCommas = Number(whole.replace("-", "")).toLocaleString("en-US");
  const sign = text.startsWith("-") ? "-" : "";
  return `${sign}${wholeWithCommas}${frac ? `.${frac}` : ""} ${currency}`;
}

export function isCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && (CURRENCIES as readonly string[]).includes(value);
}
