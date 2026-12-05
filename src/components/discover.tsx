"use client";

import { useState, type ReactNode } from "react";
import { List, MapIcon } from "lucide-react";
import { PlaceMap, type MapPlace } from "@/components/place-map";

export function Discover({ places, count, children }: {
  places: MapPlace[];
  count: number;
  children: ReactNode;
}) {
  const [view, setView] = useState<"list" | "map">("list");

  return (
    <>
      <div className="flex gap-2" aria-label="Discovery view" role="group">
        <button type="button" className="button" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={17} aria-hidden="true" /> List</button>
        <button type="button" className="button" aria-pressed={view === "map"} onClick={() => setView("map")}><MapIcon size={17} aria-hidden="true" /> Map</button>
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
