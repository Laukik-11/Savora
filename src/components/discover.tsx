"use client";

import { useState } from "react";
import { RestaurantCard } from "@/components/restaurant-card";
import type { Restaurant } from "@/types/restaurant";

const fieldClass = "min-h-11 border border-ink bg-surface px-3 py-2 text-sm";

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function Discover({ restaurants, saved }: {
  restaurants: Restaurant[];
  saved: { restaurantId: string; note: string; savedNote: string | null }[];
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [locality, setLocality] = useState("");

  const localities = [...new Set(restaurants.map((restaurant) => restaurant.location.locality))].sort();
  const terms = normalizeSearch(query).split(/\s+/u).filter(Boolean);
  const savesById = new Map(saved.map(place => [place.restaurantId, place]));
  const matches = restaurants.filter((restaurant) => {
    const searchableText = normalizeSearch([
      restaurant.name,
      restaurant.type,
      restaurant.description,
      restaurant.location.locality,
      restaurant.location.city,
      ...restaurant.cuisines,
      savesById.get(restaurant.id)?.note ?? "",
    ].join(" "));

    return (!locality || restaurant.location.locality === locality) &&
      terms.every((term) => searchableText.includes(term));
  }).sort((first, second) => Number(savesById.has(second.id)) - Number(savesById.has(first.id)));

  return (
    <>
      <section className="mt-3 mr-1 mb-9 border-2 border-ink bg-highlight p-[clamp(20px,5vw,48px)] shadow-panel" aria-labelledby="page-title">
        <h1 className="text-display" id="page-title">Where should we eat?</h1>
        <form className="mt-7 flex flex-wrap items-end gap-3" onSubmit={(event) => {
          event.preventDefault();
          setQuery(input.trim());
        }}>
          <label className="grid min-w-0 basis-full gap-1.5 text-sm font-bold sm:flex-[1_1_230px]">
            Search Bengaluru places
            <input className={`${fieldClass} w-full font-normal`} type="search" placeholder="Try biryani, café, or Indiranagar" value={input}
              onChange={(event) => setInput(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-bold">
            Neighbourhood
            <select className={fieldClass} value={locality} onChange={(event) => setLocality(event.target.value)}>
              <option value="">All neighbourhoods</option>
              {localities.map((area) => <option key={area}>{area}</option>)}
            </select>
          </label>
          <button className="min-h-11 cursor-pointer border border-ink bg-accent px-3 py-2 font-bold text-surface" type="submit">Find places</button>
        </form>
      </section>

      <section aria-labelledby="restaurants-title">
        <div className="mb-3.5 flex items-baseline justify-between gap-3">
          <h2 className="text-[clamp(22px,4vw,32px)] font-bold tracking-[-0.045em]" id="restaurants-title">{query || locality ? "Search results" : "Around Bengaluru"}</h2>
          <span className="text-sm text-muted" role="status">{matches.length} {matches.length === 1 ? "place" : "places"}</span>
        </div>
        {matches.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {matches.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant}
              savedNote={savesById.get(restaurant.id)?.savedNote} />)}
          </div>
        ) : (
          <p className="border border-outline bg-surface p-5">
            {restaurants.length ? "No matching places. Try a different search or neighbourhood." : "No places in the catalog yet."}
          </p>
        )}
      </section>
    </>
  );
}
