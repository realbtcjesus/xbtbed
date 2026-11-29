import "server-only";

export type BBox = { west: number; south: number; east: number; north: number };

const MAPBOX_TOKEN = process.env.MAPBOX_SECRET_TOKEN || process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export function hasGeocoder() {
  return Boolean(MAPBOX_TOKEN);
}

/** Finds the coordinates of a US street address with Mapbox. */
export async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number } | null> {
  if (!MAPBOX_TOKEN) return null;
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.searchParams.set("q", address);
  url.searchParams.set("country", "us");
  url.searchParams.set("limit", "1");
  url.searchParams.set("types", "address,street,postcode,place");
  url.searchParams.set("access_token", MAPBOX_TOKEN);
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { features?: { geometry: { coordinates: [number, number] } }[] };
    const coords = data.features?.[0]?.geometry.coordinates;
    return coords ? { longitude: coords[0], latitude: coords[1] } : null;
  } catch {
    return null;
  }
}

/** Finds the map area for a place name such as "Austin, TX" or "Lake Tahoe". */
export async function geocodePlace(query: string): Promise<BBox | null> {
  if (!MAPBOX_TOKEN || !query.trim()) return null;
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.searchParams.set("q", query);
  url.searchParams.set("country", "us");
  url.searchParams.set("limit", "1");
  url.searchParams.set("types", "region,postcode,district,place,locality,neighborhood");
  url.searchParams.set("access_token", MAPBOX_TOKEN);
  try {
    const res = await fetch(url, { next: { revalidate: 86_400 } });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      features?: { properties: { bbox?: [number, number, number, number] }; geometry: { coordinates: [number, number] } }[];
    };
    const f = data.features?.[0];
    if (!f) return null;
    if (f.properties.bbox) {
      const [west, south, east, north] = f.properties.bbox;
      return { west, south, east, north };
    }
    const [lng, lat] = f.geometry.coordinates;
    return { west: lng - 0.15, south: lat - 0.1, east: lng + 0.15, north: lat + 0.1 };
  } catch {
    return null;
  }
}

/**
 * Moves a point by a random 150–500 m so the public map never shows the exact address.
 */
export function approximatePoint(latitude: number, longitude: number) {
  const distanceM = 150 + Math.random() * 350;
  const angle = Math.random() * 2 * Math.PI;
  const dLat = (distanceM * Math.cos(angle)) / 111_320;
  const dLng = (distanceM * Math.sin(angle)) / (111_320 * Math.cos((latitude * Math.PI) / 180));
  return { approxLatitude: latitude + dLat, approxLongitude: longitude + dLng };
}

export function parseBBox(value: string | undefined): BBox | null {
  if (!value) return null;
  const parts = value.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [west, south, east, north] = parts;
  if (south < -90 || north > 90 || south >= north || west < -180 || east > 180 || west >= east) return null;
  return { west, south, east, north };
}
