import { z } from "zod";
import { AMENITIES, US_STATES } from "./constants";
import { CURRENCIES, parseAmount, type CurrencyCode } from "./money";

const amenityValues = new Set(AMENITIES.map((a) => a.value));
const stateCodes = new Set(US_STATES.map((s) => s.code));

const intField = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} must be a number.` })
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} can be at most ${max}.`);

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 15:00.");

const base = z.object({
  title: z.string().trim().min(10, "Use at least 10 characters.").max(80, "Keep the title under 80 characters."),
  description: z.string().trim().min(50, "Describe the place in at least 50 characters.").max(5000),
  propertyType: z.enum(["HOUSE", "APARTMENT", "CONDO", "TOWNHOUSE", "CABIN", "COTTAGE", "GUESTHOUSE", "LOFT", "TINY_HOME", "OTHER"]),
  roomType: z.enum(["ENTIRE_PLACE", "PRIVATE_ROOM", "SHARED_ROOM"]),
  maxGuests: intField("Guests", 1, 50),
  bedrooms: intField("Bedrooms", 0, 50),
  beds: intField("Beds", 1, 100),
  bathrooms: z.coerce.number().min(0, "Bathrooms can't be negative.").max(50).multipleOf(0.5, "Use whole or half numbers, like 1.5."),
  houseRules: z.string().trim().max(3000).default(""),
  checkInTime: time,
  checkOutTime: time,
  street: z.string().trim().min(3, "Enter the street address."),
  unit: z.string().trim().max(40).optional(),
  city: z.string().trim().min(2, "Enter the city."),
  state: z.string().refine((s) => stateCodes.has(s), "Choose a state."),
  postalCode: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a 5-digit ZIP code."),
  priceCurrency: z.enum(CURRENCIES),
  minNights: intField("Minimum nights", 1, 365),
  maxNights: intField("Maximum nights", 1, 365),
  weeklyDiscountPct: intField("Weekly discount", 0, 90),
  monthlyDiscountPct: intField("Monthly discount", 0, 90),
  extraGuestsAfter: z.union([z.literal(""), intField("Extra-guest threshold", 1, 50)]).optional(),
  taxRate: z
    .string()
    .trim()
    .regex(/^\d{0,2}(\.\d{1,3})?$/, "Enter a percentage like 12.5")
    .default("0"),
  cancellationPolicy: z.enum(["FLEXIBLE", "MODERATE", "LIMITED", "FIRM"]),
});

export type ListingInput = Omit<z.infer<typeof base>, "extraGuestsAfter"> & {
  amenities: string[];
  acceptsUSD: boolean;
  acceptsBTC: boolean;
  acceptsXBT: boolean;
  basePrice: number;
  weekendPrice: number | null;
  cleaningFee: number;
  extraGuestFee: number;
  extraGuestsAfter: number | null;
  taxRateBps: number;
  manualLatitude: number | null;
  manualLongitude: number | null;
};

export type FieldErrors = Partial<Record<string, string>>;

function moneyField(
  formData: FormData,
  name: string,
  currency: CurrencyCode,
  { required, label }: { required: boolean; label: string },
  errors: FieldErrors,
): number | null {
  const raw = String(formData.get(name) ?? "").trim();
  if (!raw) {
    if (required) errors[name] = `Enter ${label}.`;
    return null;
  }
  const value = parseAmount(raw, currency);
  if (value == null) {
    errors[name] =
      currency === "USD" ? `Enter ${label} like 125 or 125.50.` : `Enter ${label} like 0.0025 (up to 8 decimals).`;
    return null;
  }
  return value;
}

export function parseListingForm(formData: FormData): { data?: ListingInput; errors: FieldErrors } {
  const raw = Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string") as [string, string][],
  );
  const parsed = base.safeParse(raw);
  const errors: FieldErrors = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      errors[key] ??= issue.message;
    }
  }

  const currency = (CURRENCIES as readonly string[]).includes(raw.priceCurrency)
    ? (raw.priceCurrency as CurrencyCode)
    : "USD";
  const basePrice = moneyField(formData, "basePrice", currency, { required: true, label: "a nightly price" }, errors);
  if (basePrice === 0) errors.basePrice = "The nightly price must be more than zero.";
  const weekendPrice = moneyField(formData, "weekendPrice", currency, { required: false, label: "a weekend price" }, errors);
  const cleaningFee = moneyField(formData, "cleaningFee", currency, { required: false, label: "a cleaning fee" }, errors) ?? 0;
  const extraGuestFee = moneyField(formData, "extraGuestFee", currency, { required: false, label: "an extra-guest fee" }, errors) ?? 0;

  const amenities = formData.getAll("amenities").map(String).filter((a) => amenityValues.has(a));
  const acceptsUSD = formData.get("acceptsUSD") === "on";
  const acceptsBTC = formData.get("acceptsBTC") === "on";
  const acceptsXBT = formData.get("acceptsXBT") === "on";
  if (!acceptsUSD && !acceptsBTC && !acceptsXBT) errors.accepts = "Accept at least one way to pay.";

  const lat = raw.manualLatitude ? Number(raw.manualLatitude) : null;
  const lng = raw.manualLongitude ? Number(raw.manualLongitude) : null;

  if (parsed.success) {
    if (parsed.data.maxNights < parsed.data.minNights) errors.maxNights = "Maximum nights must be at least the minimum.";
    if (extraGuestFee > 0 && !parsed.data.extraGuestsAfter) {
      errors.extraGuestsAfter = "Say after how many guests the extra-guest fee starts.";
    }
  }
  const taxPct = Number(raw.taxRate || "0");
  if (parsed.success && taxPct > 25) errors.taxRate = "That tax rate looks too high. Check it (max 25%).";

  if (Object.keys(errors).length > 0 || !parsed.success) return { errors };

  const extraAfter = parsed.data.extraGuestsAfter;
  return {
    errors,
    data: {
      ...parsed.data,
      unit: parsed.data.unit || undefined,
      amenities,
      acceptsUSD,
      acceptsBTC,
      acceptsXBT,
      basePrice: basePrice!,
      weekendPrice,
      cleaningFee,
      extraGuestFee,
      extraGuestsAfter: typeof extraAfter === "number" ? extraAfter : null,
      taxRateBps: Math.round(taxPct * 100),
      manualLatitude: lat != null && Number.isFinite(lat) && Math.abs(lat) <= 90 ? lat : null,
      manualLongitude: lng != null && Number.isFinite(lng) && Math.abs(lng) <= 180 ? lng : null,
    },
  };
}
