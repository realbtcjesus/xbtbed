"use client";

import { useEffect, useRef } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin } from "lucide-react";

/** Shows a soft circle around the approximate location, never the exact address. */
export function ListingMap({ lat, lng, token }: { lat: number; lng: number; token?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token || !ref.current) return;
    let map: import("mapbox-gl").Map | undefined;
    import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (!ref.current) return;
      mapboxgl.accessToken = token;
      map = new mapboxgl.Map({
        container: ref.current,
        style: "mapbox://styles/mapbox/streets-v12",
        center: [lng, lat],
        zoom: 13,
        scrollZoom: false,
      });
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
      map.on("load", () => {
        map!.addSource("area", { type: "geojson", data: { type: "Point", coordinates: [lng, lat] } });
        map!.addLayer({
          id: "area",
          type: "circle",
          source: "area",
          paint: {
            "circle-radius": ["interpolate", ["exponential", 2], ["zoom"], 10, 12, 16, 400],
            "circle-color": "#d9480f",
            "circle-opacity": 0.18,
            "circle-stroke-color": "#d9480f",
            "circle-stroke-width": 1.5,
          },
        });
      });
    });
    return () => map?.remove();
  }, [lat, lng, token]);

  if (!token) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 bg-muted text-sm text-foreground/60">
        <MapPin className="size-7" />
        Map appears here once Mapbox is connected
      </div>
    );
  }
  return <div ref={ref} className="size-full" />;
}
