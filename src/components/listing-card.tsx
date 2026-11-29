import Link from "next/link";
import { formatMoney, type CurrencyCode } from "@/lib/money";
import { photoUrl } from "@/lib/photo-url";
import { PROPERTY_TYPES, ROOM_TYPES } from "@/lib/constants";
import type { ListingCardData } from "@/lib/search";
import { plural } from "@/lib/utils";

export function ListingCard({ listing, query = "" }: { listing: ListingCardData; query?: string }) {
  const type = PROPERTY_TYPES.find((t) => t.value === listing.propertyType)?.label ?? "Stay";
  const room = ROOM_TYPES.find((t) => t.value === listing.roomType)?.label;
  const href = `/rooms/${listing.id}${query}`;
  const pays = [listing.acceptsUSD && "USD", listing.acceptsBTC && "BTC", listing.acceptsXBT && "XBT"].filter(Boolean);

  return (
    <article className="group" data-listing-id={listing.id}>
      <div className="relative">
        <div className="no-scrollbar flex aspect-[20/19] snap-x snap-mandatory overflow-x-auto rounded-xl bg-muted">
          {listing.photos.map((p, i) => (
            <Link key={p.id} href={href} className="relative w-full shrink-0 snap-center" tabIndex={i === 0 ? 0 : -1}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(p.url, 640, 608)}
                alt={i === 0 ? listing.title : ""}
                loading={i === 0 ? "eager" : "lazy"}
                className="size-full object-cover"
              />
            </Link>
          ))}
        </div>
        {listing.photos.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
            {listing.photos.map((p) => (
              <span key={p.id} className="size-1.5 rounded-full bg-white/80 shadow" />
            ))}
          </div>
        )}
      </div>
      <Link href={href} className="mt-3 block">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-semibold">
            {listing.city}, {listing.state}
          </h3>
          <span className="shrink-0 text-xs font-medium text-foreground/60">{pays.join(" · ")}</span>
        </div>
        <p className="truncate text-foreground/70">{listing.title}</p>
        <p className="text-foreground/70">
          {room === "Entire place" ? type : room} · {plural(listing.bedrooms, "bedroom")} · {plural(listing.beds, "bed")}
        </p>
        <p className="mt-1">
          <span className="font-semibold">{formatMoney(listing.basePrice, listing.priceCurrency as CurrencyCode)}</span>{" "}
          <span className="text-foreground/70">night</span>
        </p>
      </Link>
    </article>
  );
}
