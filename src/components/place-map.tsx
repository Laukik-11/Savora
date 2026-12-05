"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";

export type MapPlace = {
  name: string;
  locality: string;
  latitude: number;
  longitude: number;
  saved?: boolean;
};

export function PlaceMap({ places }: { places: MapPlace[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element || places.length === 0) return;
    let active = true;
    let map: LeafletMap | undefined;

    void import("leaflet").then((leaflet) => {
      if (!active) return;
      const instance = leaflet.map(element, { scrollWheelZoom: false, maxZoom: 19 });
      map = instance;
      leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).on("tileerror", () => {
        if (active) setUnavailable(true);
      }).addTo(instance);

      const locations = places.map(({ latitude, longitude }) => leaflet.latLng(latitude, longitude));
      const bounds = leaflet.latLngBounds(locations);
      instance.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });

      places.forEach((place, index) => {
        const name = `${place.name}, ${place.locality}`;
        const detail = document.createElement("div");
        const heading = document.createElement("strong");
        heading.textContent = name;
        detail.append(heading);
        if (place.saved) {
          const saved = document.createElement("div");
          saved.textContent = "From your saves";
          detail.append(saved);
        }
        const link = document.createElement("a");
        link.href = `https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=18/${place.latitude}/${place.longitude}`;
        link.textContent = "Open street map";
        detail.append(document.createElement("br"), link);
        const icon = leaflet.divIcon({
          className: "",
          iconSize: [20, 20],
          iconAnchor: [10, 10],
          html: place.saved
            ? '<span class="block size-5 rounded-full border-2 border-ink bg-highlight"></span>'
            : '<span class="block size-5 rounded-full border-2 border-white bg-accent"></span>',
        });
        leaflet.marker(locations[index], { icon, title: name }).bindPopup(detail).addTo(instance);
      });
    }).catch(() => {
      if (active) setUnavailable(true);
    });

    return () => {
      active = false;
      map?.remove();
    };
  }, [places]);

  if (!places.length) return <p className="text-muted">No places in this view have confirmed map locations.</p>;

  return (
    <>
      <div ref={container} className="relative isolate h-88 overflow-hidden rounded-card border border-outline bg-subtle" aria-label="Restaurant map" />
      {unavailable && <p role="status" className="text-sm text-muted">Some map tiles are unavailable. You can still browse the list.</p>}
    </>
  );
}

export function PlaylistMap({ places }: { places: MapPlace[] }) {
  const [showMap, setShowMap] = useState(false);

  return (
    <div className="my-3 grid gap-2">
      <button type="button" aria-expanded={showMap} className="w-fit font-bold text-accent" onClick={() => setShowMap(!showMap)}>
        {showMap ? "Hide playlist map" : "Show playlist map"}
      </button>
      {showMap && <PlaceMap places={places} />}
    </div>
  );
}
