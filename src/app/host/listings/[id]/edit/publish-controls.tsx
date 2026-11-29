"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { publishListingAction, unpublishListingAction } from "../../../actions";

export function PublishControls({
  listingId,
  status,
  photoCount,
  minPhotos,
}: {
  listingId: string;
  status: string;
  photoCount: number;
  minPhotos: number;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ready = photoCount >= minPhotos;

  if (status === "SUSPENDED") {
    return <p className="text-sm text-red-700">This listing is suspended and hidden from guests. Contact xbtbed support.</p>;
  }

  if (status === "PUBLISHED") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Your listing is live</p>
          <p className="text-sm text-foreground/70">Guests can find it in search.</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/rooms/${listingId}`} className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold underline">
            View listing
          </Link>
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await unpublishListingAction(listingId);
                router.refresh();
              })
            }
          >
            Unlist
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="font-semibold">{ready ? "Ready to publish" : "Not published yet"}</p>
        <p className="text-sm text-foreground/70">
          {ready
            ? "Publish to show this listing in search."
            : `Add ${minPhotos - photoCount} more photo${minPhotos - photoCount === 1 ? "" : "s"} to publish (minimum ${minPhotos}).`}
        </p>
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>
      <Button
        disabled={!ready || pending}
        onClick={() =>
          start(async () => {
            const res = await publishListingAction(listingId);
            if ("error" in res && res.error) setError(res.error);
            router.refresh();
          })
        }
      >
        {pending ? "Publishing…" : "Publish listing"}
      </Button>
    </div>
  );
}
