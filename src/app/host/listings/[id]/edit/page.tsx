import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { hasGeocoder } from "@/lib/geo";
import { requireUser } from "@/lib/session";
import { MIN_PHOTOS_TO_PUBLISH } from "@/lib/constants";
import { saveListingAction } from "../../../actions";
import { listingToFormValues } from "../../../form-defaults";
import { ListingForm } from "../../../listing-form";
import { PhotoManager } from "../../../photo-manager";
import { PublishControls } from "./publish-controls";

export const metadata = { title: "Edit listing" };

export default async function EditListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const { id } = await params;
  const { step } = await searchParams;
  const user = await requireUser(`/host/listings/${id}/edit`);
  const listing = await db.listing.findFirst({
    where: { id, hostId: user.id },
    include: { photos: { orderBy: { position: "asc" } } },
  });
  if (!listing) notFound();

  const photoCount = listing.photos.length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/host" className="inline-flex items-center gap-1 text-sm font-medium text-foreground/70 hover:text-foreground">
        <ChevronLeft className="size-4" /> Your listings
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{listing.title}</h1>
        <Badge variant={listing.status === "PUBLISHED" ? "green" : listing.status === "SUSPENDED" ? "red" : "amber"}>
          {listing.status === "PUBLISHED" ? "Listed" : listing.status.charAt(0) + listing.status.slice(1).toLowerCase()}
        </Badge>
      </div>

      <div className="mt-6 rounded-2xl border p-5">
        <PublishControls
          listingId={listing.id}
          status={listing.status}
          photoCount={photoCount}
          minPhotos={MIN_PHOTOS_TO_PUBLISH}
        />
      </div>

      <section id="photos" className="mt-10 scroll-mt-24">
        <h2 className="text-xl font-semibold">Photos</h2>
        {step === "photos" && (
          <p className="mt-1 text-sm text-foreground/70">Step 2 of 2: add photos, then publish your listing.</p>
        )}
        <div className="mt-4">
          <PhotoManager listingId={listing.id} photos={listing.photos.map((p) => ({ id: p.id, url: p.url }))} />
        </div>
      </section>

      <div className="my-12 border-t" />

      <ListingForm
        action={saveListingAction.bind(null, listing.id)}
        defaults={listingToFormValues(listing)}
        manualCoordinates={!hasGeocoder()}
        submitLabel="Save changes"
      />
    </div>
  );
}
