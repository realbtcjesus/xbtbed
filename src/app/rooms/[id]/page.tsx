import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Grid3x3, ShieldCheck, Star } from "lucide-react";
import { AvailabilityCalendar } from "@/components/availability-calendar";
import { ListingMap } from "@/components/listing-map";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { AMENITIES, CANCELLATION_EXTRA, CANCELLATION_POLICIES, PROPERTY_TYPES, ROOM_TYPES } from "@/lib/constants";
import { CURRENCY_LABEL, formatMoney, type CurrencyCode } from "@/lib/money";
import { photoUrl } from "@/lib/photo-url";
import { dayString, isQuoteError, quoteStay } from "@/lib/pricing";
import { toUsdCents } from "@/lib/rates";
import { getCurrentUser } from "@/lib/session";
import { plural } from "@/lib/utils";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }>;
};

async function loadListing(id: string) {
  return db.listing.findUnique({
    where: { id },
    include: {
      photos: { orderBy: { position: "asc" } },
      host: { select: { id: true, name: true, image: true, createdAt: true, suspendedAt: true } },
      blocks: { where: { endDate: { gte: new Date() } }, select: { startDate: true, endDate: true } },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const l = await db.listing.findUnique({ where: { id }, select: { title: true, city: true, state: true, status: true } });
  if (!l || l.status !== "PUBLISHED") return { title: "Listing" };
  return { title: `${l.title} · ${l.city}, ${l.state}` };
}

export default async function ListingPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const [listing, viewer] = await Promise.all([loadListing(id), getCurrentUser()]);
  if (!listing) notFound();
  const isOwner = viewer?.id === listing.hostId;
  const visible = listing.status === "PUBLISHED" && !listing.host.suspendedAt;
  if (!visible && !isOwner && !viewer?.isAdmin) notFound();

  const currency = listing.priceCurrency as CurrencyCode;
  const money = (n: number) => formatMoney(n, currency);
  const type = PROPERTY_TYPES.find((t) => t.value === listing.propertyType)?.label ?? "Place";
  const room = ROOM_TYPES.find((t) => t.value === listing.roomType)?.label ?? "";
  const policy = CANCELLATION_POLICIES.find((p) => p.value === listing.cancellationPolicy)!;
  const hostName = listing.host.name?.split(" ")[0] ?? "your host";
  const guests = Math.max(1, Number.parseInt(sp.guests ?? "1", 10) || 1);

  let quote = null as ReturnType<typeof quoteStay> | null;
  let unavailable = false;
  if (sp.checkIn && sp.checkOut) {
    quote = quoteStay(listing, sp.checkIn, sp.checkOut, guests);
    if (!isQuoteError(quote)) {
      const start = Date.parse(`${sp.checkIn}T00:00:00Z`);
      const end = Date.parse(`${sp.checkOut}T00:00:00Z`);
      unavailable = listing.blocks.some((b) => b.startDate.getTime() < end && b.endDate.getTime() > start);
    }
  }
  const okQuote = quote && !isQuoteError(quote) && !unavailable ? quote : null;
  const usdHint = (n: number) => {
    if (currency === "USD") return null;
    const cents = toUsdCents(n, currency);
    return cents != null ? `≈ ${formatMoney(cents, "USD")}` : null;
  };
  const pays = (["USD", "BTC", "XBT"] as const).filter((c) => listing[`accepts${c}`]);
  const photos = listing.photos;
  const today = dayString(new Date());

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16">
      {!visible && (
        <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Preview: guests can&apos;t see this listing yet.{" "}
          <Link href={`/host/listings/${listing.id}/edit`} className="font-semibold underline">
            Edit listing
          </Link>
        </div>
      )}

      <h1 className="text-2xl font-semibold sm:text-3xl">{listing.title}</h1>
      <p className="mt-1 text-foreground/70">
        {listing.city}, {listing.state}
      </p>

      {/* Photo gallery */}
      <div className="relative mt-5">
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory overflow-x-auto sm:hidden">
          {photos.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.id} src={photoUrl(p.url, 800, 600)} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full shrink-0 snap-center object-cover" />
          ))}
        </div>
        <div className="hidden h-[26rem] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl sm:grid">
          {photos.slice(0, 5).map((p, i) => (
            <Link
              key={p.id}
              href={`/rooms/${listing.id}/photos#photo-${i}`}
              className={i === 0 ? "col-span-2 row-span-2" : ""}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(p.url, i === 0 ? 1200 : 600, i === 0 ? 900 : 450)}
                alt={`Photo ${i + 1}`}
                className="size-full object-cover transition hover:brightness-90"
              />
            </Link>
          ))}
        </div>
        {photos.length > 0 && (
          <Link
            href={`/rooms/${listing.id}/photos`}
            className="absolute bottom-4 right-4 hidden items-center gap-2 rounded-lg border border-foreground bg-background px-4 py-2 text-sm font-semibold sm:flex"
          >
            <Grid3x3 className="size-4" /> Show all photos
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          <section className="border-b pb-6">
            <h2 className="text-xl font-semibold">
              {room === "Entire place" ? `Entire ${type.toLowerCase()}` : `${room} in a ${type.toLowerCase()}`} in {listing.city}
            </h2>
            <p className="mt-1 text-foreground/70">
              {plural(listing.maxGuests, "guest")} · {plural(listing.bedrooms, "bedroom")} · {plural(listing.beds, "bed")} ·{" "}
              {plural(listing.bathrooms, "bath")}
            </p>
            <p className="mt-2 flex items-center gap-1 text-sm font-medium">
              <Star className="size-4 fill-foreground" /> New listing · No reviews yet
            </p>
          </section>

          <section className="flex items-center gap-4 border-b py-6">
            <span className="flex size-12 items-center justify-center rounded-full bg-foreground/80 text-lg font-semibold text-background">
              {hostName.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="font-semibold">Hosted by {hostName}</p>
              <p className="text-sm text-foreground/60">
                Hosting since {listing.host.createdAt.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </p>
            </div>
          </section>

          <section className="border-b py-6">
            <p className="whitespace-pre-line leading-relaxed">{listing.description}</p>
          </section>

          <section className="border-b py-8">
            <h2 className="text-xl font-semibold">What this place offers</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {AMENITIES.filter((a) => listing.amenities.includes(a.value)).map((a) => (
                <li key={a.value} className="flex items-center gap-3">
                  <Check className="size-5 text-foreground/70" /> {a.label}
                </li>
              ))}
            </ul>
          </section>

          <section className="border-b py-8">
            <h2 className="text-xl font-semibold">Availability</h2>
            <p className="mt-1 text-sm text-foreground/60">
              {listing.minNights > 1 ? `${listing.minNights}-night minimum. ` : ""}Crossed-out dates are not available.
            </p>
            <div className="mt-5">
              <AvailabilityCalendar blocks={listing.blocks} checkIn={okQuote ? sp.checkIn : null} checkOut={okQuote ? sp.checkOut : null} />
            </div>
          </section>

          <section className="border-b py-8">
            <h2 className="text-xl font-semibold">Where you&apos;ll be</h2>
            <p className="mt-1 text-foreground/70">
              {listing.city}, {listing.state}. The exact address is shared after your booking is confirmed.
            </p>
            <div className="mt-4 h-72 overflow-hidden rounded-2xl sm:h-96">
              <ListingMap lat={listing.approxLatitude} lng={listing.approxLongitude} token={process.env.NEXT_PUBLIC_MAPBOX_TOKEN} />
            </div>
          </section>

          <section className="grid gap-8 border-b py-8 sm:grid-cols-2">
            <div>
              <h2 className="text-lg font-semibold">House rules</h2>
              <ul className="mt-3 space-y-1.5 text-foreground/80">
                <li>Check-in after {formatTime(listing.checkInTime)}</li>
                <li>Checkout before {formatTime(listing.checkOutTime)}</li>
                <li>{plural(listing.maxGuests, "guest")} maximum</li>
                {listing.houseRules
                  .split("\n")
                  .map((r) => r.trim())
                  .filter(Boolean)
                  .map((r) => (
                    <li key={r}>{r}</li>
                  ))}
              </ul>
            </div>
            <div>
              <h2 className="text-lg font-semibold">Cancellation policy: {policy.label}</h2>
              <p className="mt-3 text-foreground/80">{policy.summary} {policy.details}</p>
              <p className="mt-2 text-sm text-foreground/60">{CANCELLATION_EXTRA}</p>
            </div>
          </section>

          <section className="py-8">
            <h2 className="text-xl font-semibold">Reviews</h2>
            <p className="mt-2 text-foreground/70">No reviews yet. Reviews appear after guests&apos; stays.</p>
          </section>
        </div>

        {/* Booking box */}
        <aside id="book" className="scroll-mt-24 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border p-6 shadow-xl">
            <p>
              <span className="text-2xl font-semibold">{money(listing.basePrice)}</span>{" "}
              <span className="text-foreground/70">night</span>
            </p>
            {listing.weekendPrice && (
              <p className="text-sm text-foreground/60">{money(listing.weekendPrice)} on Friday and Saturday nights</p>
            )}
            {usdHint(listing.basePrice) && <p className="text-sm text-foreground/60">{usdHint(listing.basePrice)} per night</p>}

            <form action={`/rooms/${listing.id}#book`} className="mt-5 overflow-hidden rounded-xl border">
              <div className="grid grid-cols-2 divide-x border-b">
                <label className="px-3 py-2">
                  <span className="block text-[10px] font-bold uppercase">Check-in</span>
                  <input type="date" name="checkIn" min={today} defaultValue={sp.checkIn} required className="w-full text-sm outline-none" />
                </label>
                <label className="px-3 py-2">
                  <span className="block text-[10px] font-bold uppercase">Checkout</span>
                  <input type="date" name="checkOut" min={today} defaultValue={sp.checkOut} required className="w-full text-sm outline-none" />
                </label>
              </div>
              <label className="block px-3 py-2">
                <span className="block text-[10px] font-bold uppercase">Guests</span>
                <input type="number" name="guests" min={1} max={listing.maxGuests} defaultValue={guests} className="w-full text-sm outline-none" />
              </label>
              <button className="w-full border-t bg-muted py-2.5 text-sm font-semibold hover:bg-muted/60">Check price</button>
            </form>

            {quote && isQuoteError(quote) && <p className="mt-4 text-sm text-red-700">{quote.error}</p>}
            {unavailable && <p className="mt-4 text-sm text-red-700">Those dates aren&apos;t available. Try different dates.</p>}

            <button
              disabled
              className="mt-4 h-12 w-full rounded-lg bg-brand font-semibold text-white opacity-60"
              title="Booking opens in the next update"
            >
              Request to book
            </button>
            <p className="mt-2 text-center text-sm text-foreground/60">
              Booking opens soon. You won&apos;t be charged until the host accepts.
            </p>

            {okQuote && (
              <dl className="mt-5 space-y-3 text-foreground/80" data-testid="price-breakdown">
                <Row
                  label={
                    new Set(okQuote.nightly.map((n) => n.price)).size === 1
                      ? `${money(okQuote.nightly[0].price)} × ${plural(okQuote.nights, "night")}`
                      : `${money(Math.round(okQuote.nightsSubtotal / okQuote.nights))} avg × ${plural(okQuote.nights, "night")}`
                  }
                  value={money(okQuote.nightsSubtotal)}
                />
                {okQuote.discount > 0 && <Row label={okQuote.discountLabel!} value={`−${money(okQuote.discount)}`} green />}
                {okQuote.extraGuestTotal > 0 && <Row label="Extra guest fee" value={money(okQuote.extraGuestTotal)} />}
                {okQuote.cleaningFee > 0 && <Row label="Cleaning fee" value={money(okQuote.cleaningFee)} />}
                {okQuote.taxes > 0 && <Row label={`Taxes (${listing.taxRateBps / 100}%)`} value={money(okQuote.taxes)} />}
                <div className="flex justify-between border-t pt-4 font-semibold text-foreground">
                  <dt>Total</dt>
                  <dd className="text-right">
                    {money(okQuote.total)}
                    {usdHint(okQuote.total) && <span className="block text-sm font-normal text-foreground/60">{usdHint(okQuote.total)}</span>}
                  </dd>
                </div>
              </dl>
            )}

            <div className="mt-6 border-t pt-5">
              <p className="text-sm font-semibold">Pay with</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {pays.map((c) => (
                  <Badge key={c} variant="outline" title={CURRENCY_LABEL[c]}>
                    {c}
                  </Badge>
                ))}
              </div>
              {currency !== "USD" && (
                <p className="mt-2 text-xs text-foreground/60">
                  Priced in {currency}. Other currencies are converted at checkout.
                </p>
              )}
              <p className="mt-3 flex items-start gap-2 text-xs text-foreground/60">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" /> No guest service fee. The price you see is what you pay, plus any cleaning fee and taxes.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile booking bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t bg-background px-4 py-3 lg:hidden">
        <div>
          <p className="font-semibold">
            {okQuote ? money(okQuote.total) : money(listing.basePrice)}{" "}
            <span className="font-normal text-foreground/70">{okQuote ? "total" : "night"}</span>
          </p>
          {okQuote && <p className="text-xs text-foreground/60">{plural(okQuote.nights, "night")} · {sp.checkIn} → {sp.checkOut}</p>}
        </div>
        <a href="#book" className="rounded-lg bg-brand px-5 py-3 font-semibold text-white">
          {okQuote ? "Price details" : "Check price"}
        </a>
      </div>
    </div>
  );
}

function Row({ label, value, green }: { label: string; value: string; green?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="underline decoration-foreground/30 underline-offset-2">{label}</dt>
      <dd className={green ? "text-green-700" : ""}>{value}</dd>
    </div>
  );
}

function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}
