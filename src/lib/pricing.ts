// Price quote for a stay. Pure function, no database access, so it can be tested.
// All amounts are in the listing's own currency, in smallest units.

export type PricingInput = {
  basePrice: number;
  weekendPrice: number | null;
  cleaningFee: number;
  extraGuestFee: number;
  extraGuestsAfter: number | null;
  weeklyDiscountPct: number;
  monthlyDiscountPct: number;
  taxRateBps: number;
  minNights: number;
  maxNights: number;
  maxGuests: number;
};

export type NightPrice = { date: string; price: number; weekend: boolean };

export type Quote = {
  nights: number;
  nightly: NightPrice[];
  nightsSubtotal: number;
  discountLabel: string | null;
  discount: number;
  extraGuestTotal: number;
  cleaningFee: number;
  taxes: number;
  total: number;
  /** xbtbed's 10% host-only fee. Not charged to the guest; shown to hosts only. */
  hostFee: number;
  hostPayout: number;
};

export type QuoteError = { error: string };

export const PLATFORM_FEE_PCT = 10;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Parses "2026-12-24" into a UTC midnight Date, or null. */
export function parseDay(value: string | undefined | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : d;
}

export function dayString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: Date, checkOut: Date): number {
  return Math.round((checkOut.getTime() - checkIn.getTime()) / DAY_MS);
}

export function quoteStay(
  listing: PricingInput,
  checkInStr: string,
  checkOutStr: string,
  guests: number,
): Quote | QuoteError {
  const checkIn = parseDay(checkInStr);
  const checkOut = parseDay(checkOutStr);
  if (!checkIn || !checkOut) return { error: "Choose check-in and checkout dates." };
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) return { error: "Checkout must be after check-in." };
  if (nights < listing.minNights) return { error: `This place has a ${listing.minNights}-night minimum.` };
  if (nights > listing.maxNights) return { error: `This place has a ${listing.maxNights}-night maximum.` };
  if (!Number.isInteger(guests) || guests < 1) return { error: "Add at least 1 guest." };
  if (guests > listing.maxGuests) return { error: `This place allows up to ${listing.maxGuests} guests.` };

  const nightly: NightPrice[] = [];
  for (let i = 0; i < nights; i++) {
    const day = new Date(checkIn.getTime() + i * DAY_MS);
    const weekday = day.getUTCDay(); // 5 = Friday night, 6 = Saturday night
    const weekend = weekday === 5 || weekday === 6;
    const price = weekend && listing.weekendPrice ? listing.weekendPrice : listing.basePrice;
    nightly.push({ date: dayString(day), price, weekend });
  }
  const nightsSubtotal = nightly.reduce((sum, n) => sum + n.price, 0);

  let discountPct = 0;
  let discountLabel: string | null = null;
  if (nights >= 28 && listing.monthlyDiscountPct > 0) {
    discountPct = listing.monthlyDiscountPct;
    discountLabel = "Monthly stay discount";
  } else if (nights >= 7 && listing.weeklyDiscountPct > 0) {
    discountPct = listing.weeklyDiscountPct;
    discountLabel = "Weekly stay discount";
  }
  const discount = Math.round((nightsSubtotal * discountPct) / 100);

  const extraGuests =
    listing.extraGuestsAfter != null && listing.extraGuestFee > 0
      ? Math.max(0, guests - listing.extraGuestsAfter)
      : 0;
  const extraGuestTotal = extraGuests * listing.extraGuestFee * nights;

  const taxable = nightsSubtotal - discount + extraGuestTotal + listing.cleaningFee;
  const taxes = Math.round((taxable * listing.taxRateBps) / 10_000);
  const total = taxable + taxes;

  // The 10% fee is taken from the host's share of the stay (not from taxes).
  const hostFee = Math.round((taxable * PLATFORM_FEE_PCT) / 100);

  return {
    nights,
    nightly,
    nightsSubtotal,
    discountLabel,
    discount,
    extraGuestTotal,
    cleaningFee: listing.cleaningFee,
    taxes,
    total,
    hostFee,
    hostPayout: taxable - hostFee,
  };
}

export function isQuoteError(q: Quote | QuoteError): q is QuoteError {
  return "error" in q;
}
