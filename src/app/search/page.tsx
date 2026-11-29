import type { Metadata } from "next";
import Link from "next/link";
import { List, Map as MapIcon } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { SearchBar } from "@/components/search-bar";
import { SearchMap } from "@/components/search-map";
import { formatMoney, type CurrencyCode } from "@/lib/money";
import { parseSearchParams, searchListings, type SearchParams } from "@/lib/search";
import { cn, plural } from "@/lib/utils";
import { Filters } from "./filters";

export const metadata: Metadata = { title: "Find a stay" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams & { view?: string }> }) {
  const raw = await searchParams;
  const f = parseSearchParams(raw);
  const { listings, area } = await searchListings(f);
  const showMap = raw.view === "map";

  // Carry dates and guests to the listing page so the price is ready there.
  const carry = new URLSearchParams();
  if (f.checkIn && f.checkOut) {
    carry.set("checkIn", f.checkIn);
    carry.set("checkOut", f.checkOut);
  }
  if (f.guests > 1) carry.set("guests", String(f.guests));
  const query = carry.size ? `?${carry}` : "";

  const toggle = new URLSearchParams(
    Object.entries(raw).filter(([k, v]) => k !== "view" && typeof v === "string") as [string, string][],
  );
  if (!showMap) toggle.set("view", "map");

  const heading = f.bbox ? "this map area" : f.location || "the United States";

  return (
    <div>
      <div className="border-b px-4 py-3 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[110rem] flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            location={f.location}
            checkIn={f.checkIn}
            checkOut={f.checkOut}
            guests={f.guests}
            className="flex-1 lg:max-w-4xl"
          />
          <div className="flex justify-end">
            <Filters f={f} bbox={raw.bbox} />
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[110rem]">
        <section className={cn("min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10", showMap && "hidden lg:block")}>
          <h1 className="text-sm font-semibold">
            {listings.length === 60 ? "60+ places" : plural(listings.length, "place")} in {heading}
          </h1>
          {listings.length === 0 ? (
            <div className="mt-10 max-w-md">
              <p className="text-lg font-semibold">No exact matches</p>
              <p className="mt-1 text-foreground/70">
                Try changing your dates, removing filters, or zooming out on the map.
              </p>
              <Link href="/search" className="mt-4 inline-block font-semibold underline">
                Clear search
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {listings.map((l) => (
                <ListingCard key={l.id} listing={l} query={query} />
              ))}
            </div>
          )}
        </section>

        <aside
          className={cn(
            "sticky top-20 h-[calc(100dvh-5rem)] lg:block lg:w-[42%] xl:w-[38%]",
            showMap ? "block w-full" : "hidden",
          )}
        >
          <SearchMap
            token={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
            area={area}
            listings={listings.map((l) => ({
              id: l.id,
              lat: l.approxLatitude,
              lng: l.approxLongitude,
              title: l.title,
              price: formatMoney(l.basePrice, l.priceCurrency as CurrencyCode),
            }))}
          />
        </aside>
      </div>

      <Link
        href={`/search?${toggle}`}
        className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background shadow-xl lg:hidden"
      >
        {showMap ? (
          <>
            Show list <List className="size-4" />
          </>
        ) : (
          <>
            Show map <MapIcon className="size-4" />
          </>
        )}
      </Link>
    </div>
  );
}
