import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { SearchBar } from "@/components/search-bar";
import { db } from "@/lib/db";
import { listingCardSelect } from "@/lib/search";

export default async function HomePage() {
  const listings = await db.listing.findMany({
    where: { status: "PUBLISHED", host: { suspendedAt: null } },
    orderBy: { publishedAt: "desc" },
    take: 12,
    select: listingCardSelect,
  });

  return (
    <div>
      <section className="border-b bg-gradient-to-b from-orange-50 to-background">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-10 text-center sm:px-6 sm:pt-16">
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Stays across the US.<br className="sm:hidden" /> Pay your way.</h1>
          <p className="mx-auto mt-3 max-w-xl text-foreground/70 sm:text-lg">
            Book homes from local hosts in US dollars, Bitcoin or Bitcoin BLAKE2b. No guest service fees.
          </p>
          <SearchBar className="mx-auto mt-8 max-w-4xl text-left" />
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
            {["USD by card", "BTC on-chain", "XBT on-chain"].map((t) => (
              <span key={t} className="rounded-full border bg-background px-3 py-1 font-medium">
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-semibold">Newest places</h2>
          <Link href="/search" className="text-sm font-semibold underline">
            Show all
          </Link>
        </div>
        {listings.length === 0 ? (
          <p className="mt-6 text-foreground/70">No places are listed yet. Be the first to host!</p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-foreground p-8 text-background sm:flex-row sm:items-center sm:p-12">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Host on xbtbed</h2>
            <p className="mt-2 max-w-lg text-background/75">
              Set your price in USD, BTC or XBT. Crypto payments go straight to your own wallet. xbtbed keeps a simple 10% host fee.
            </p>
          </div>
          <Link href="/host" className="rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">
            Start hosting
          </Link>
        </div>
      </section>
    </div>
  );
}
