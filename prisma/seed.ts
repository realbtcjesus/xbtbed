// Test data for a development or preview database. Never run this on the live database.
// Run: npx prisma db seed
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import type { CancellationPolicy, Currency, PropertyType } from "../src/generated/prisma/enums";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

type Seed = {
  title: string; city: string; state: string; zip: string; lat: number; lng: number;
  type: PropertyType; guests: number; bedrooms: number; beds: number; baths: number;
  currency: Currency; price: number; weekend?: number; cleaning: number;
  amenities: string[]; policy: CancellationPolicy; pays: Currency[]; tax: number;
};

// Prices are in smallest units: USD cents, BTC/XBT satoshis.
const SEEDS: Seed[] = [
  { title: "Bright beach bungalow steps from the sand", city: "Santa Monica", state: "CA", zip: "90401", lat: 34.0195, lng: -118.4912, type: "HOUSE", guests: 4, bedrooms: 2, beds: 2, baths: 1, currency: "USD", price: 28500, weekend: 34000, cleaning: 9000, amenities: ["wifi", "kitchen", "beach_access", "patio", "washer", "air_conditioning", "smoke_alarm"], policy: "MODERATE", pays: ["USD", "BTC"], tax: 1400 },
  { title: "Mountain cabin with hot tub and big views", city: "Breckenridge", state: "CO", zip: "80424", lat: 39.4817, lng: -106.0384, type: "CABIN", guests: 6, bedrooms: 3, beds: 4, baths: 2, currency: "BTC", price: 420000, cleaning: 120000, amenities: ["wifi", "kitchen", "hot_tub", "fireplace", "ski_in_out", "free_parking", "heating"], policy: "FIRM", pays: ["BTC", "XBT"], tax: 1050 },
  { title: "Adobe casita under desert skies", city: "Santa Fe", state: "NM", zip: "87501", lat: 35.687, lng: -105.9378, type: "GUESTHOUSE", guests: 2, bedrooms: 1, beds: 1, baths: 1, currency: "USD", price: 14900, cleaning: 4500, amenities: ["wifi", "kitchen", "patio", "self_check_in", "free_parking", "heating"], policy: "FLEXIBLE", pays: ["USD", "BTC", "XBT"], tax: 1300 },
  { title: "Lakefront cottage with private dock", city: "Lake Placid", state: "NY", zip: "12946", lat: 44.2795, lng: -73.9799, type: "COTTAGE", guests: 5, bedrooms: 2, beds: 3, baths: 1.5, currency: "USD", price: 21000, weekend: 26000, cleaning: 7500, amenities: ["wifi", "kitchen", "lake_access", "fireplace", "bbq_grill", "pets_allowed"], policy: "LIMITED", pays: ["USD"], tax: 800 },
  { title: "Downtown loft near Congress Avenue", city: "Austin", state: "TX", zip: "78701", lat: 30.2672, lng: -97.7431, type: "LOFT", guests: 3, bedrooms: 1, beds: 2, baths: 1, currency: "XBT", price: 950000, cleaning: 150000, amenities: ["wifi", "workspace", "air_conditioning", "gym", "self_check_in", "tv"], policy: "MODERATE", pays: ["XBT", "BTC"], tax: 1500 },
  { title: "Quiet forest retreat by the river", city: "Asheville", state: "NC", zip: "28801", lat: 35.5951, lng: -82.5515, type: "CABIN", guests: 4, bedrooms: 2, beds: 2, baths: 1, currency: "USD", price: 16500, cleaning: 6000, amenities: ["wifi", "kitchen", "fireplace", "patio", "pets_allowed", "free_parking"], policy: "MODERATE", pays: ["USD", "BTC"], tax: 1300 },
  { title: "Pastel cottage a block from the ocean", city: "Miami Beach", state: "FL", zip: "33139", lat: 25.7907, lng: -80.13, type: "COTTAGE", guests: 4, bedrooms: 2, beds: 2, baths: 2, currency: "USD", price: 31000, weekend: 38000, cleaning: 11000, amenities: ["wifi", "pool", "beach_access", "air_conditioning", "washer", "dryer"], policy: "FIRM", pays: ["USD", "BTC", "XBT"], tax: 1300 },
  { title: "Ski-season condo at the base of the lifts", city: "Park City", state: "UT", zip: "84060", lat: 40.6461, lng: -111.498, type: "CONDO", guests: 6, bedrooms: 2, beds: 3, baths: 2, currency: "BTC", price: 610000, cleaning: 150000, amenities: ["wifi", "kitchen", "ski_in_out", "hot_tub", "fireplace", "washer"], policy: "LIMITED", pays: ["BTC"], tax: 1200 },
  { title: "Sunny ranch house with mountain views", city: "Scottsdale", state: "AZ", zip: "85251", lat: 33.4942, lng: -111.9261, type: "HOUSE", guests: 8, bedrooms: 4, beds: 5, baths: 3, currency: "USD", price: 39500, cleaning: 15000, amenities: ["wifi", "pool", "bbq_grill", "air_conditioning", "free_parking", "ev_charger"], policy: "MODERATE", pays: ["USD", "XBT"], tax: 1400 },
  { title: "Lake house with kayaks and fire pit", city: "Traverse City", state: "MI", zip: "49684", lat: 44.7631, lng: -85.6206, type: "HOUSE", guests: 7, bedrooms: 3, beds: 4, baths: 2, currency: "USD", price: 26000, cleaning: 9500, amenities: ["wifi", "kitchen", "lake_access", "bbq_grill", "washer", "dryer"], policy: "FLEXIBLE", pays: ["USD", "BTC"], tax: 600 },
  { title: "Brownstone apartment in a leafy neighborhood", city: "Chicago", state: "IL", zip: "60614", lat: 41.9214, lng: -87.6513, type: "APARTMENT", guests: 2, bedrooms: 1, beds: 1, baths: 1, currency: "USD", price: 13500, cleaning: 5000, amenities: ["wifi", "kitchen", "workspace", "heating", "air_conditioning", "self_check_in"], policy: "MODERATE", pays: ["USD"], tax: 1740 },
  { title: "Tiny home in the redwoods", city: "Mendocino", state: "CA", zip: "95460", lat: 39.3077, lng: -123.7995, type: "TINY_HOME", guests: 2, bedrooms: 1, beds: 1, baths: 1, currency: "XBT", price: 600000, cleaning: 100000, amenities: ["wifi", "patio", "heating", "free_parking"], policy: "FLEXIBLE", pays: ["XBT"], tax: 1000 },
  { title: "Gulf-view condo with balcony", city: "Gulf Shores", state: "AL", zip: "36542", lat: 30.246, lng: -87.7008, type: "CONDO", guests: 6, bedrooms: 2, beds: 3, baths: 2, currency: "USD", price: 22000, weekend: 27500, cleaning: 8500, amenities: ["wifi", "pool", "beach_access", "patio", "air_conditioning"], policy: "LIMITED", pays: ["USD", "BTC", "XBT"], tax: 1300 },
  { title: "Historic townhouse near the river walk", city: "Savannah", state: "GA", zip: "31401", lat: 32.0809, lng: -81.0912, type: "TOWNHOUSE", guests: 5, bedrooms: 2, beds: 3, baths: 2.5, currency: "USD", price: 23500, cleaning: 8000, amenities: ["wifi", "kitchen", "workspace", "patio", "washer", "dryer"], policy: "MODERATE", pays: ["USD", "BTC"], tax: 1300 },
];

function nearby(lat: number, lng: number) {
  const d = 0.003;
  return { approxLatitude: lat + (Math.random() - 0.5) * d, approxLongitude: lng + (Math.random() - 0.5) * d };
}

async function main() {
  if (process.env.VERCEL_ENV === "production") throw new Error("Refusing to add test data to the live site.");

  const host = await db.user.upsert({
    where: { email: "demo-host@example.com" },
    update: {},
    create: { email: "demo-host@example.com", name: "Dana Rivera", emailVerified: new Date(), bio: "Test host account." },
  });
  await db.listing.deleteMany({ where: { hostId: host.id } });

  const today = new Date();
  const day = (offset: number) =>
    new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offset));

  for (const [i, s] of SEEDS.entries()) {
    const listing = await db.listing.create({
      data: {
        hostId: host.id,
        status: "PUBLISHED",
        publishedAt: new Date(Date.now() - i * 3_600_000),
        title: s.title,
        description: `${s.title}. A comfortable, well-kept place in ${s.city} with everything you need for a relaxing stay. Fast wifi, fresh linens and a fully stocked kitchen. Walk to cafes and local favorites.\n\nThis is a test listing created for the xbtbed preview.`,
        propertyType: s.type,
        maxGuests: s.guests,
        bedrooms: s.bedrooms,
        beds: s.beds,
        bathrooms: s.baths,
        amenities: [...s.amenities, "smoke_alarm", "co_alarm"],
        houseRules: "No parties or events\nNo smoking\nQuiet hours after 10 pm",
        street: `${100 + i * 7} Main Street`,
        city: s.city,
        state: s.state,
        postalCode: s.zip,
        latitude: s.lat,
        longitude: s.lng,
        ...nearby(s.lat, s.lng),
        priceCurrency: s.currency,
        basePrice: s.price,
        weekendPrice: s.weekend ?? null,
        cleaningFee: s.cleaning,
        minNights: s.type === "CABIN" ? 2 : 1,
        weeklyDiscountPct: 10,
        monthlyDiscountPct: 20,
        taxRateBps: s.tax,
        acceptsUSD: s.pays.includes("USD"),
        acceptsBTC: s.pays.includes("BTC"),
        acceptsXBT: s.pays.includes("XBT"),
        cancellationPolicy: s.policy,
        photos: {
          create: [0, 1, 2, 3, 4].map((j) => ({ url: `/seed/listing-${String(i).padStart(2, "0")}-${j}.jpg`, position: j })),
        },
        blocks: {
          create: [
            { startDate: day(10 + i), endDate: day(13 + i), reason: "HOST_BLOCKED" },
            { startDate: day(30 + i), endDate: day(34 + i), reason: "HOST_BLOCKED" },
          ],
        },
      },
    });
    console.log(`  ${listing.title}`);
  }
  console.log(`Seeded ${SEEDS.length} test listings for ${host.email}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
