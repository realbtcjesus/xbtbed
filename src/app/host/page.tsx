import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { formatMoney, type CurrencyCode } from "@/lib/money";
import { photoUrl } from "@/lib/photo-url";
import { requireUser } from "@/lib/session";
import { MIN_PHOTOS_TO_PUBLISH } from "@/lib/constants";

export const metadata = { title: "Host dashboard" };

const STATUS: Record<string, { label: string; variant: "green" | "amber" | "default" | "red" }> = {
  PUBLISHED: { label: "Listed", variant: "green" },
  DRAFT: { label: "Draft", variant: "amber" },
  UNLISTED: { label: "Unlisted", variant: "default" },
  SUSPENDED: { label: "Suspended", variant: "red" },
};

export default async function HostDashboard() {
  const user = await requireUser("/host");
  const listings = await db.listing.findMany({
    where: { hostId: user.id },
    orderBy: { createdAt: "desc" },
    include: { photos: { orderBy: { position: "asc" }, take: 1 }, _count: { select: { photos: true } } },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-foreground/60">Host dashboard</p>
          <h1 className="text-3xl font-semibold">Your listings</h1>
        </div>
        <Link href="/host/listings/new" className={buttonVariants()}>
          <Plus /> Create a listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed p-10 text-center">
          <h2 className="text-lg font-semibold">List your first place</h2>
          <p className="mx-auto mt-2 max-w-md text-foreground/70">
            Tell guests about your place, add photos, set your price in USD, BTC or XBT, and publish when you&apos;re ready.
          </p>
          <Link href="/host/listings/new" className={buttonVariants({ className: "mt-6" })}>
            Get started
          </Link>
        </div>
      ) : (
        <ul className="mt-8 divide-y rounded-2xl border">
          {listings.map((l) => {
            const status = STATUS[l.status];
            const cover = l.photos[0];
            return (
              <li key={l.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Link href={`/host/listings/${l.id}/edit`} className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoUrl(cover.url, 200, 132)} alt="" className="size-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{l.title}</p>
                    <p className="text-sm text-foreground/60">
                      {l.city}, {l.state} · {formatMoney(l.basePrice, l.priceCurrency as CurrencyCode)} / night
                    </p>
                    {l.status === "DRAFT" && l._count.photos < MIN_PHOTOS_TO_PUBLISH && (
                      <p className="text-sm text-amber-800">
                        {l._count.photos} of {MIN_PHOTOS_TO_PUBLISH} photos added
                      </p>
                    )}
                  </div>
                </Link>
                <div className="flex items-center gap-3 sm:justify-end">
                  <Badge variant={status.variant}>{status.label}</Badge>
                  {l.status === "PUBLISHED" && (
                    <Link href={`/rooms/${l.id}`} className="text-sm font-semibold underline">
                      View
                    </Link>
                  )}
                  <Link href={`/host/listings/${l.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    Edit
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ["Booking requests", "Arrives in the next update (Phase 2)."],
          ["Earnings & payouts", "By currency, once bookings open."],
          ["Crypto wallets", "Connect BTC and XBT wallets in Phase 3."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-2xl border p-5">
            <p className="font-semibold">{title}</p>
            <p className="mt-1 text-sm text-foreground/60">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
