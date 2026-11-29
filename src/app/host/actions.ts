"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { v2 as cloudinary } from "cloudinary";
import { db } from "@/lib/db";
import { approximatePoint, geocodeAddress, hasGeocoder } from "@/lib/geo";
import { parseListingForm, type FieldErrors } from "@/lib/listing-schema";
import { requireUser } from "@/lib/session";
import { MIN_PHOTOS_TO_PUBLISH } from "@/lib/constants";
import { cloudinaryConfigured } from "@/lib/uploads";

export type SaveListingState = {
  errors?: FieldErrors;
  message?: string;
  saved?: boolean;
  values?: Record<string, string | boolean | string[]>;
};

/** Keeps what the host typed, so a failed save doesn't empty the form. */
function formValues(formData: FormData): Record<string, string | boolean | string[]> {
  const values: Record<string, string | boolean | string[]> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string" || key.startsWith("$")) continue;
    if (key === "amenities") values.amenities = [...((values.amenities as string[]) ?? []), value];
    else if (key.startsWith("accepts")) values[key] = value === "on";
    else values[key] = value;
  }
  values.amenities ??= [];
  return values;
}

/** Loads a listing only if the signed-in person is its host. */
async function ownListing(listingId: string) {
  const user = await requireUser(`/host/listings/${listingId}/edit`);
  const listing = await db.listing.findFirst({ where: { id: listingId, hostId: user.id } });
  if (!listing) throw new Error("Listing not found.");
  return { user, listing };
}

export async function saveListingAction(
  listingId: string | null,
  _prev: SaveListingState,
  formData: FormData,
): Promise<SaveListingState> {
  const user = await requireUser(listingId ? `/host/listings/${listingId}/edit` : "/host/listings/new");
  const { data, errors } = parseListingForm(formData);
  if (!data) return { errors, message: "Please fix the highlighted fields.", values: formValues(formData) };

  const existing = listingId ? await db.listing.findFirst({ where: { id: listingId, hostId: user.id } }) : null;
  if (listingId && !existing) return { message: "Listing not found." };

  const addressChanged =
    !existing ||
    existing.street !== data.street ||
    existing.city !== data.city ||
    existing.state !== data.state ||
    existing.postalCode !== data.postalCode;

  let coords = existing ? { latitude: existing.latitude, longitude: existing.longitude } : null;
  if (hasGeocoder()) {
    if (addressChanged) {
      coords = await geocodeAddress(`${data.street}, ${data.city}, ${data.state} ${data.postalCode}`);
      if (!coords) {
        return { errors: { street: "We couldn't find this address on the map. Check it and try again." }, values: formValues(formData) };
      }
    }
  } else if (data.manualLatitude != null && data.manualLongitude != null) {
    coords = { latitude: data.manualLatitude, longitude: data.manualLongitude };
  }
  if (!coords) {
    return {
      errors: { manualLatitude: "Enter the latitude and longitude (the map service isn't set up yet)." },
      values: formValues(formData),
    };
  }
  const moved = !existing || existing.latitude !== coords.latitude || existing.longitude !== coords.longitude;

  const { manualLatitude: _a, manualLongitude: _b, taxRate: _c, ...fields } = data;
  void _a; void _b; void _c;
  const values = {
    ...fields,
    unit: fields.unit ?? null,
    latitude: coords.latitude,
    longitude: coords.longitude,
    ...(moved ? approximatePoint(coords.latitude, coords.longitude) : {}),
  };

  if (existing) {
    await db.listing.update({ where: { id: existing.id }, data: values });
    revalidatePath(`/rooms/${existing.id}`);
    revalidatePath("/host");
    return { saved: true, message: "Changes saved." };
  }

  const created = await db.listing.create({
    data: {
      ...values,
      approxLatitude: values.approxLatitude ?? coords.latitude,
      approxLongitude: values.approxLongitude ?? coords.longitude,
      hostId: user.id,
    },
  });
  redirect(`/host/listings/${created.id}/edit?step=photos`);
}

export async function publishListingAction(listingId: string) {
  const { listing } = await ownListing(listingId);
  const photos = await db.listingPhoto.count({ where: { listingId } });
  if (photos < MIN_PHOTOS_TO_PUBLISH) {
    return { error: `Add at least ${MIN_PHOTOS_TO_PUBLISH} photos before publishing (you have ${photos}).` };
  }
  if (listing.status === "SUSPENDED") return { error: "This listing is suspended. Contact xbtbed support." };
  await db.listing.update({
    where: { id: listingId },
    data: { status: "PUBLISHED", publishedAt: listing.publishedAt ?? new Date() },
  });
  revalidatePath("/host");
  revalidatePath(`/rooms/${listingId}`);
  return { ok: true };
}

export async function unpublishListingAction(listingId: string) {
  const { listing } = await ownListing(listingId);
  if (listing.status === "PUBLISHED") {
    await db.listing.update({ where: { id: listingId }, data: { status: "UNLISTED" } });
  }
  revalidatePath("/host");
  revalidatePath(`/rooms/${listingId}`);
  return { ok: true };
}

// ---------- Photos ----------

export async function getUploadSignatureAction(listingId: string) {
  await ownListing(listingId);
  if (!cloudinaryConfigured()) return { mode: "local" as const };
  const timestamp = Math.round(Date.now() / 1000);
  const folder = `xbtbed/listings/${listingId}`;
  const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, process.env.CLOUDINARY_API_SECRET!);
  return {
    mode: "cloudinary" as const,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    timestamp,
    folder,
    signature,
  };
}

export async function addPhotoAction(
  listingId: string,
  photo: { url: string; publicId?: string | null; width?: number | null; height?: number | null },
) {
  await ownListing(listingId);
  const allowed =
    photo.url.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`) ||
    (!cloudinaryConfigured() && photo.url.startsWith("/uploads/"));
  if (!allowed) throw new Error("Photo address not allowed.");
  const count = await db.listingPhoto.count({ where: { listingId } });
  if (count >= 50) return { error: "A listing can have up to 50 photos." };
  await db.listingPhoto.create({
    data: {
      listingId,
      url: photo.url,
      publicId: photo.publicId ?? null,
      width: photo.width ?? null,
      height: photo.height ?? null,
      position: count,
    },
  });
  revalidatePath(`/host/listings/${listingId}/edit`);
  revalidatePath(`/rooms/${listingId}`);
  return { ok: true };
}

async function ownPhoto(photoId: string) {
  const photo = await db.listingPhoto.findUnique({ where: { id: photoId }, include: { listing: true } });
  if (!photo) throw new Error("Photo not found.");
  await ownListing(photo.listingId);
  return photo;
}

async function renumber(listingId: string, orderedIds: string[]) {
  await db.$transaction(
    orderedIds.map((id, position) => db.listingPhoto.update({ where: { id }, data: { position } })),
  );
  revalidatePath(`/host/listings/${listingId}/edit`);
  revalidatePath(`/rooms/${listingId}`);
}

export async function deletePhotoAction(photoId: string) {
  const photo = await ownPhoto(photoId);
  await db.listingPhoto.delete({ where: { id: photoId } });
  if (photo.publicId && cloudinaryConfigured()) {
    await cloudinary.uploader.destroy(photo.publicId).catch(() => {});
  }
  const rest = await db.listingPhoto.findMany({ where: { listingId: photo.listingId }, orderBy: { position: "asc" } });
  await renumber(photo.listingId, rest.map((p) => p.id));
  return { ok: true };
}

export async function movePhotoAction(photoId: string, to: "left" | "right" | "cover") {
  const photo = await ownPhoto(photoId);
  const photos = await db.listingPhoto.findMany({ where: { listingId: photo.listingId }, orderBy: { position: "asc" } });
  const ids = photos.map((p) => p.id);
  const i = ids.indexOf(photoId);
  const j = to === "cover" ? 0 : to === "left" ? i - 1 : i + 1;
  if (j < 0 || j >= ids.length || i === j) return { ok: true };
  ids.splice(i, 1);
  ids.splice(j, 0, photoId);
  await renumber(photo.listingId, ids);
  return { ok: true };
}
