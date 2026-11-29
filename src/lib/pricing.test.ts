import { describe, expect, it } from "vitest";
import { formatMoney, parseAmount, toDecimalString } from "./money";
import { isQuoteError, quoteStay, type PricingInput } from "./pricing";

const listing: PricingInput = {
  basePrice: 10000, // $100
  weekendPrice: 15000, // $150 on Fri/Sat nights
  cleaningFee: 5000,
  extraGuestFee: 2000,
  extraGuestsAfter: 2,
  weeklyDiscountPct: 10,
  monthlyDiscountPct: 25,
  taxRateBps: 1000, // 10%
  minNights: 2,
  maxNights: 60,
  maxGuests: 6,
};

describe("quoteStay", () => {
  it("prices weekday and weekend nights", () => {
    // 2026-12-03 is a Thursday: Thu, Fri, Sat nights
    const q = quoteStay(listing, "2026-12-03", "2026-12-06", 2);
    if (isQuoteError(q)) throw new Error(q.error);
    expect(q.nights).toBe(3);
    expect(q.nightly.map((n) => n.price)).toEqual([10000, 15000, 15000]);
    expect(q.nightsSubtotal).toBe(40000);
    expect(q.discount).toBe(0);
    expect(q.taxes).toBe(4500); // 10% of 400 + 50 cleaning
    expect(q.total).toBe(49500);
    expect(q.hostFee).toBe(4500);
    expect(q.hostPayout).toBe(40500);
  });

  it("adds extra-guest fees per night above the threshold", () => {
    const q = quoteStay(listing, "2026-12-07", "2026-12-09", 4); // Mon, Tue
    if (isQuoteError(q)) throw new Error(q.error);
    expect(q.extraGuestTotal).toBe(2 * 2000 * 2);
  });

  it("applies weekly and monthly discounts", () => {
    const week = quoteStay(listing, "2026-12-07", "2026-12-14", 1);
    const month = quoteStay(listing, "2026-12-01", "2026-12-29", 1);
    if (isQuoteError(week) || isQuoteError(month)) throw new Error("unexpected");
    expect(week.discountLabel).toBe("Weekly stay discount");
    expect(week.discount).toBe(Math.round(week.nightsSubtotal * 0.1));
    expect(month.discountLabel).toBe("Monthly stay discount");
    expect(month.discount).toBe(Math.round(month.nightsSubtotal * 0.25));
  });

  it("enforces night and guest limits", () => {
    expect(quoteStay(listing, "2026-12-07", "2026-12-08", 1)).toEqual({ error: "This place has a 2-night minimum." });
    expect(quoteStay(listing, "2026-12-08", "2026-12-07", 1)).toEqual({ error: "Checkout must be after check-in." });
    expect(isQuoteError(quoteStay(listing, "2026-12-07", "2026-12-10", 7))).toBe(true);
    expect(isQuoteError(quoteStay(listing, "2026-02-30", "2026-03-03", 1))).toBe(true);
  });

  it("works in satoshis for BTC listings", () => {
    const btc = { ...listing, basePrice: 150_000, weekendPrice: null, cleaningFee: 20_000, extraGuestFee: 0, taxRateBps: 0 };
    const q = quoteStay(btc, "2026-12-07", "2026-12-10", 2);
    if (isQuoteError(q)) throw new Error(q.error);
    expect(q.total).toBe(470_000);
  });
});

describe("money", () => {
  it("parses and formats amounts exactly", () => {
    expect(parseAmount("125", "USD")).toBe(12500);
    expect(parseAmount("$1,250.5", "USD")).toBe(125050);
    expect(parseAmount("12.345", "USD")).toBeNull();
    expect(parseAmount("0.0015", "BTC")).toBe(150000);
    expect(parseAmount("0.123456789", "XBT")).toBeNull();
    expect(parseAmount("abc", "USD")).toBeNull();
    expect(toDecimalString(150000, "BTC")).toBe("0.0015");
    expect(toDecimalString(12550, "USD")).toBe("125.50");
    expect(formatMoney(12500, "USD")).toBe("$125");
    expect(formatMoney(12550, "USD")).toBe("$125.50");
    expect(formatMoney(150000, "XBT")).toBe("0.0015 XBT");
    expect(formatMoney(250_000_000, "BTC")).toBe("2.5 BTC");
  });
});
