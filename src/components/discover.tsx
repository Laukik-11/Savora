"use client";

import { useState, type ReactNode } from "react";
import { PlaceMap, type MapPlace } from "@/components/place-map";

export function Discover({ places, count, children }: {
  places: MapPlace[];
  count: number;
  children: ReactNode;
}) {
  const [view, setView] = useState<"list" | "map">("list");

  return (
    <>
      <div className="mb-4 flex gap-2" aria-label="Discovery view" role="group">
        <button type="button" className="border border-outline px-3 py-2 aria-pressed:bg-soft" aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        <button type="button" className="border border-outline px-3 py-2 aria-pressed:bg-soft" aria-pressed={view === "map"} onClick={() => setView("map")}>Map</button>
      </div>
      {view === "map" && <div className="mb-4 grid gap-2">
        <PlaceMap places={places} />
        {places.length > 0 && places.length < count && (
          <p className="text-sm text-muted">Showing {places.length} of {count} places on this page. All are listed below.</p>
        )}
      </div>}
      {children}
    </>
  );
}
