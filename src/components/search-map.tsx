"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Map as MapboxMap, Marker } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin } from "lucide-react";

export type MapListing = { id: string; lat: number; lng: number; price: string; title: string };
type Area = { west: number; south: number; east: number; north: number } | null;

const US_CENTER: [number, number] = [-98.5, 39.5];

export function SearchMap({ listings, area, token }: { listings: MapListing[]; area: Area; token?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapboxMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const userMoved = useRef(false);
  const [moveSearch, setMoveSearch] = useState(true);
  const moveSearchRef = useRef(moveSearch);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const paramsRef = useRef(params);

  useEffect(() => {
    moveSearchRef.current = moveSearch;
    paramsRef.current = params;
  }, [moveSearch, params]);

  // Create the map once.
  useEffect(() => {
    if (!token || !container.current || map.current) return;
    let cancelled = false;
    import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (cancelled || !container.current) return;
      mapboxgl.accessToken = token;
      const m = new mapboxgl.Map({
        container: container.current,
        style: "mapbox://styles/mapbox/streets-v12",
        center: US_CENTER,
        zoom: 3,
        cooperativeGestures: false,
      });
      m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
      m.on("dragstart", () => (userMoved.current = true));
      m.on("zoomstart", (e) => {
        if ((e as { originalEvent?: unknown }).originalEvent) userMoved.current = true;
      });
      m.on("moveend", () => {
        if (!userMoved.current || !moveSearchRef.current) return;
        userMoved.current = false;
        const b = m.getBounds();
        if (!b) return;
        const next = new URLSearchParams(paramsRef.current.toString());
        next.set("bbox", [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(4)).join(","));
        next.delete("location");
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
      });
      map.current = m;
      placeMarkers(mapboxgl);
      fitView();
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function placeMarkers(mapboxgl: typeof import("mapbox-gl").default) {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = listings.map((l) => {
      const el = document.createElement("a");
      el.href = `/rooms/${l.id}`;
      el.className =
        "rounded-full bg-white px-2.5 py-1 text-sm font-semibold text-neutral-900 shadow-md ring-1 ring-black/10 transition hover:scale-110 hover:bg-neutral-900 hover:text-white";
      el.textContent = l.price;
      el.title = l.title;
      el.dataset.markerFor = l.id;
      return new mapboxgl.Marker({ element: el }).setLngLat([l.lng, l.lat]).addTo(m);
    });
  }

  function fitView() {
    const m = map.current;
    if (!m) return;
    if (area) {
      const padding = paramsRef.current.get("bbox") ? 0 : 20;
      m.fitBounds([[area.west, area.south], [area.east, area.north]], { duration: 0, padding });
    } else if (listings.length) {
      const lngs = listings.map((l) => l.lng);
      const lats = listings.map((l) => l.lat);
      m.fitBounds(
        [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        { duration: 0, padding: 60, maxZoom: 12 },
      );
    }
  }

  // Refresh markers when results change.
  useEffect(() => {
    if (!map.current) return;
    import("mapbox-gl").then(({ default: mapboxgl }) => placeMarkers(mapboxgl));
    if (!params.get("bbox")) fitView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listings, area]);

  if (!token) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 bg-muted p-6 text-center text-sm text-foreground/60">
        <MapPin className="size-8" />
        <p className="font-medium text-foreground/80">Map appears here once Mapbox is connected</p>
        <p>{listings.length} places in these results</p>
      </div>
    );
  }

  return (
    <div className="relative size-full">
      <div ref={container} className="size-full" />
      <label className="absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-md">
        <input type="checkbox" checked={moveSearch} onChange={(e) => setMoveSearch(e.target.checked)} className="accent-neutral-900" />
        Search as I move the map
      </label>
    </div>
  );
}
