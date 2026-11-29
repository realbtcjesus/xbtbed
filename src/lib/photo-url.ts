/**
 * Returns a resized, compressed version of a photo URL.
 * Cloudinary photos get automatic format and quality at the requested width.
 * Other URLs (local test photos) are returned unchanged.
 */
export function photoUrl(url: string, width: number, height?: number): string {
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) return url;
  const crop = height ? `,h_${height},c_fill,g_auto` : ",c_limit";
  return url.replace(marker, `${marker}f_auto,q_auto,w_${width}${crop}/`);
}
