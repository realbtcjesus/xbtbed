import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { photoUrl } from "@/lib/photo-url";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Photos" };

export default async function PhotosPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [listing, viewer] = await Promise.all([
    db.listing.findUnique({ where: { id }, include: { photos: { orderBy: { position: "asc" } } } }),
    getCurrentUser(),
  ]);
  if (!listing || (listing.status !== "PUBLISHED" && viewer?.id !== listing.hostId)) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <Link href={`/rooms/${id}`} className="inline-flex items-center gap-1 rounded-full p-2 font-medium hover:bg-muted">
        <ChevronLeft className="size-5" /> Back to listing
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">{listing.title}</h1>
      <div className="mt-6 space-y-3">
        {listing.photos.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} id={`photo-${i}`} src={photoUrl(p.url, 1400)} alt={`Photo ${i + 1}`} className="w-full scroll-mt-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
