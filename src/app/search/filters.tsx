import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { AMENITIES, PROPERTY_TYPES } from "@/lib/constants";
import type { SearchFilters } from "@/lib/search";

export function Filters({ f, bbox }: { f: SearchFilters; bbox?: string }) {
  const active =
    (f.minPriceUsd != null ? 1 : 0) +
    (f.maxPriceUsd != null ? 1 : 0) +
    f.types.length +
    f.amenities.length +
    (f.pay ? 1 : 0);
  const keep = {
    location: f.location || undefined,
    checkIn: f.checkIn ?? undefined,
    checkOut: f.checkOut ?? undefined,
    guests: f.guests > 1 ? String(f.guests) : undefined,
    bbox,
  };
  const clearHref =
    "/search?" + new URLSearchParams(Object.entries(keep).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold hover:border-foreground [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal className="size-4" /> Filters
        {active > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-xs text-background">
            {active}
          </span>
        )}
      </summary>
      <form
        action="/search"
        className="absolute right-0 z-30 mt-2 max-h-[75vh] w-[min(92vw,34rem)] overflow-y-auto rounded-2xl border bg-background p-6 shadow-2xl"
      >
        {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}

        <fieldset>
          <legend className="text-lg font-semibold">Price per night (USD)</legend>
          <p className="text-sm text-foreground/60">BTC and XBT prices are compared at the current rate.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="rounded-lg border px-3 py-2">
              <span className="block text-xs text-foreground/60">Minimum</span>
              <span className="flex items-center gap-1">
                $<input name="minPrice" type="number" min={0} defaultValue={f.minPriceUsd ?? ""} className="w-full outline-none" />
              </span>
            </label>
            <label className="rounded-lg border px-3 py-2">
              <span className="block text-xs text-foreground/60">Maximum</span>
              <span className="flex items-center gap-1">
                $<input name="maxPrice" type="number" min={0} defaultValue={f.maxPriceUsd ?? ""} className="w-full outline-none" />
              </span>
            </label>
          </div>
        </fieldset>

        <fieldset className="mt-6 border-t pt-6">
          <legend className="text-lg font-semibold">Pay with</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {[["", "Any"], ["USD", "USD"], ["BTC", "BTC"], ["XBT", "XBT"]].map(([value, label]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name="pay" value={value} defaultChecked={(f.pay ?? "") === value} className="peer sr-only" />
                <span className="block rounded-full border px-4 py-2 text-sm peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6 border-t pt-6">
          <legend className="text-lg font-semibold">Property type</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {PROPERTY_TYPES.map((t) => (
              <label key={t.value} className="cursor-pointer">
                <input type="checkbox" name="type" value={t.value} defaultChecked={f.types.includes(t.value)} className="peer sr-only" />
                <span className="block rounded-full border px-4 py-2 text-sm peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background">
                  {t.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6 border-t pt-6">
          <legend className="text-lg font-semibold">Amenities</legend>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AMENITIES.filter((a) => a.group !== "Safety").map((a) => (
              <label key={a.value} className="flex cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" name="amenities" value={a.value} defaultChecked={f.amenities.includes(a.value)} className="size-5 accent-neutral-900" />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="sticky -bottom-6 -mx-6 -mb-6 mt-6 flex items-center justify-between border-t bg-background px-6 py-4">
          <Link href={clearHref} className="text-sm font-semibold underline">
            Clear all
          </Link>
          <button className="rounded-lg bg-foreground px-5 py-3 text-sm font-semibold text-background">Show places</button>
        </div>
      </form>
    </details>
  );
}
