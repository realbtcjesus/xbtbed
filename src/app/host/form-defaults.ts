import type { Listing } from "@/generated/prisma/client";
import { toDecimalString, type CurrencyCode } from "@/lib/money";
import type { ListingFormValues } from "./listing-form";

export function listingToFormValues(l: Listing): ListingFormValues {
  const c = l.priceCurrency as CurrencyCode;
  const money = (v: number | null) => (v ? toDecimalString(v, c) : "");
  return {
    title: l.title,
    description: l.description,
    propertyType: l.propertyType,
    roomType: l.roomType,
    maxGuests: String(l.maxGuests),
    bedrooms: String(l.bedrooms),
    beds: String(l.beds),
    bathrooms: String(l.bathrooms),
    amenities: l.amenities,
    houseRules: l.houseRules,
    checkInTime: l.checkInTime,
    checkOutTime: l.checkOutTime,
    street: l.street,
    unit: l.unit ?? "",
    city: l.city,
    state: l.state,
    postalCode: l.postalCode,
    manualLatitude: String(l.latitude),
    manualLongitude: String(l.longitude),
    priceCurrency: c,
    basePrice: money(l.basePrice),
    weekendPrice: money(l.weekendPrice),
    cleaningFee: money(l.cleaningFee),
    extraGuestFee: money(l.extraGuestFee),
    extraGuestsAfter: l.extraGuestsAfter ? String(l.extraGuestsAfter) : "",
    minNights: String(l.minNights),
    maxNights: String(l.maxNights),
    weeklyDiscountPct: String(l.weeklyDiscountPct),
    monthlyDiscountPct: String(l.monthlyDiscountPct),
    taxRate: String(l.taxRateBps / 100),
    acceptsUSD: l.acceptsUSD,
    acceptsBTC: l.acceptsBTC,
    acceptsXBT: l.acceptsXBT,
    cancellationPolicy: l.cancellationPolicy,
  };
}
