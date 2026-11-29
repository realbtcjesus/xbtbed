import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { PropertyType } from "@/generated/prisma/enums";
import { db } from "./db";
import { geocodePlace, parseBBox, type BBox } from "./geo";
import { nightsBetween, parseDay } from "./pricing";
import { getUsdRates } from "./rates";
import { AMENITIES, PROPERTY_TYPES, US_STATES } from "./constants";
import { isCurrency, type CurrencyCode } from "./money";

export type SearchParams = {
  location?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: string;
  minPrice?: string;
  maxPrice?: string;
  type?: string | string[];
  amenities?: string | string[];
  pay?: string;
  bbox?: string;
};

export type SearchFilters = {
  location: string;
  checkIn: string | null;
  checkOut: string | null;
  guests: number;
  minPriceUsd: number | null;
  maxPriceUsd: number | null;
  types: PropertyType[];
  amenities: string[];
  pay: CurrencyCode | null;
  bbox: BBox | null;
};

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? v.split(",") : []).map((s) => s.trim()).filter(Boolean);

export function parseSearchParams(p: SearchParams): SearchFilters {
  const checkIn = parseDay(p.checkIn);
  const checkOut = parseDay(p.checkOut);
  const validDates = checkIn && checkOut && nightsBetween(checkIn, checkOut) >= 1;
  const guests = Math.min(50, Math.max(1, Number.parseInt(p.guests ?? "1", 10) || 1));
  const price = (v?: string) => {
    const n = Number(v);
    return v && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
  };
  const typeValues = new Set(PROPERTY_TYPES.map((t) => t.value as string));
  const amenityValues = new Set(AMENITIES.map((a) => a.value));
  return {
    location: (p.location ?? "").trim().slice(0, 100),
    checkIn: validDates ? p.checkIn! : null,
    checkOut: validDates ? p.checkOut! : null,
    guests,
    minPriceUsd: price(p.minPrice),
    maxPriceUsd: price(p.maxPrice),
    types: list(p.type).filter((t) => typeValues.has(t)) as PropertyType[],
    amenities: list(p.amenities).filter((a) => amenityValues.has(a)),
    pay: isCurrency(p.pay) ? p.pay : null,
    bbox: parseBBox(p.bbox),
  };
}

export type SearchResult = Awaited<ReturnType<typeof searchListings>>;

export async function searchListings(f: SearchFilters, limit = 60) {
  const where: Prisma.Sql[] = [Prisma.sql`l."status" = 'PUBLISHED'`, Prisma.sql`u."suspendedAt" IS NULL`];

  // Where: the visible map area, or the place typed in the search box.
  let area: BBox | null = f.bbox;
  if (!area && f.location) area = await geocodePlace(f.location);
  if (area) {
    where.push(
      Prisma.sql`l."location" && ST_MakeEnvelope(${area.west}, ${area.south}, ${area.east}, ${area.north}, 4326)::geography`,
    );
  } else if (f.location) {
    // No map service yet: match the city and/or state by name.
    const parts = f.location.split(",").map((s) => s.trim()).filter(Boolean);
    const stateOf = (t: string) =>
      US_STATES.find((s) => s.code.toLowerCase() === t.toLowerCase() || s.name.toLowerCase() === t.toLowerCase())?.code;
    const last = parts.at(-1) ?? "";
    const state = stateOf(last);
    const city = state ? (parts.length > 1 ? parts[0] : null) : parts[0];
    if (state) where.push(Prisma.sql`l."state" = ${state}`);
    if (city) where.push(Prisma.sql`l."city" ILIKE ${`${city.replace(/[%_]/g, "")}%`}`);
  }

  where.push(Prisma.sql`l."maxGuests" >= ${f.guests}`);

  if (f.checkIn && f.checkOut) {
    const nights = nightsBetween(parseDay(f.checkIn)!, parseDay(f.checkOut)!);
    where.push(Prisma.sql`l."minNights" <= ${nights} AND l."maxNights" >= ${nights}`);
    where.push(Prisma.sql`NOT EXISTS (
      SELECT 1 FROM "CalendarBlock" b
      WHERE b."listingId" = l."id"
        AND b."startDate" < ${f.checkOut}::date
        AND b."endDate" > ${f.checkIn}::date
    )`);
  }

  if (f.types.length) {
    where.push(Prisma.sql`l."propertyType"::text IN (${Prisma.join(f.types)})`);
  }
  if (f.amenities.length) {
    where.push(Prisma.sql`l."amenities" @> ${f.amenities}::text[]`);
  }
  if (f.pay === "USD") where.push(Prisma.sql`l."acceptsUSD"`);
  if (f.pay === "BTC") where.push(Prisma.sql`l."acceptsBTC"`);
  if (f.pay === "XBT") where.push(Prisma.sql`l."acceptsXBT"`);

  if (f.minPriceUsd != null || f.maxPriceUsd != null) {
    // Nightly price in US cents. Crypto-priced listings are converted at the current rate.
    const rates = getUsdRates();
    const usdCents = Prisma.sql`(CASE l."priceCurrency"
      WHEN 'USD' THEN l."basePrice"::float8
      WHEN 'BTC' THEN l."basePrice"::float8 / 1e8 * ${rates.BTC ?? null}::float8 * 100
      WHEN 'XBT' THEN l."basePrice"::float8 / 1e8 * ${rates.XBT ?? null}::float8 * 100
    END)`;
    const min = (f.minPriceUsd ?? 0) * 100;
    const max = f.maxPriceUsd != null ? f.maxPriceUsd * 100 : Number.MAX_SAFE_INTEGER;
    where.push(Prisma.sql`(${usdCents} IS NULL OR ${usdCents} BETWEEN ${min} AND ${max})`);
  }

  const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT l."id" FROM "Listing" l
    JOIN "User" u ON u."id" = l."hostId"
    WHERE ${Prisma.join(where, " AND ")}
    ORDER BY l."publishedAt" DESC NULLS LAST, l."id"
    LIMIT ${limit}
  `);

  const ids = rows.map((r) => r.id);
  const listings = await db.listing.findMany({
    where: { id: { in: ids } },
    select: listingCardSelect,
  });
  const order = new Map(ids.map((id, i) => [id, i]));
  listings.sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  return { listings, area };
}

export const listingCardSelect = {
  id: true,
  title: true,
  city: true,
  state: true,
  propertyType: true,
  roomType: true,
  maxGuests: true,
  bedrooms: true,
  beds: true,
  priceCurrency: true,
  basePrice: true,
  approxLatitude: true,
  approxLongitude: true,
  acceptsUSD: true,
  acceptsBTC: true,
  acceptsXBT: true,
  photos: { orderBy: { position: "asc" }, take: 5, select: { id: true, url: true } },
} satisfies Prisma.ListingSelect;

export type ListingCardData = Prisma.ListingGetPayload<{ select: typeof listingCardSelect }>;
