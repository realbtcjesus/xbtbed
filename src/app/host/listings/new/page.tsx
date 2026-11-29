import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { hasGeocoder } from "@/lib/geo";
import { requireUser } from "@/lib/session";
import { saveListingAction } from "../../actions";
import { ListingForm } from "../../listing-form";

export const metadata = { title: "Create a listing" };

export default async function NewListingPage() {
  await requireUser("/host/listings/new");
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Link href="/host" className="inline-flex items-center gap-1 text-sm font-medium text-foreground/70 hover:text-foreground">
        <ChevronLeft className="size-4" /> Your listings
      </Link>
      <h1 className="mt-3 text-3xl font-semibold">Create a listing</h1>
      <p className="mt-2 text-foreground/70">Step 1 of 2: describe your place. Next you&apos;ll add photos.</p>
      <div className="mt-8">
        <ListingForm
          action={saveListingAction.bind(null, null)}
          defaults={{ acceptsUSD: true, amenities: [] }}
          manualCoordinates={!hasGeocoder()}
          submitLabel="Save and add photos"
        />
      </div>
    </div>
  );
}
