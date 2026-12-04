"use client";

import { useState } from "react";
import { RestaurantCard } from "@/components/restaurant-card";
import type { Restaurant } from "@/types/restaurant";

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function Discover({ restaurants }: { restaurants: Restaurant[] }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [locality, setLocality] = useState("");

  const localities = [...new Set(restaurants.map((restaurant) => restaurant.location.locality))].sort();
  const terms = normalizeSearch(query).split(/\s+/u).filter(Boolean);
  const matches = restaurants.filter((restaurant) => {
    const searchableText = normalizeSearch([
      restaurant.name,
      restaurant.type,
      restaurant.description,
      restaurant.location.locality,
      restaurant.location.city,
      ...restaurant.cuisines,
    ].join(" "));

    return (!locality || restaurant.location.locality === locality) &&
      terms.every((term) => searchableText.includes(term));
  });

  return (
    <>
      <section className="introduction" aria-labelledby="page-title">
        <h1 id="page-title">Where should we eat?</h1>
        <form className="discovery-form" onSubmit={(event) => {
          event.preventDefault();
          setQuery(input.trim());
        }}>
          <label className="search-field">
            Search Bengaluru places
            <input type="search" placeholder="Try biryani, café, or Indiranagar" value={input}
              onChange={(event) => setInput(event.target.value)} />
          </label>
          <label>
            Neighbourhood
            <select value={locality} onChange={(event) => setLocality(event.target.value)}>
              <option value="">All neighbourhoods</option>
              {localities.map((area) => <option key={area}>{area}</option>)}
            </select>
          </label>
          <button type="submit">Find places</button>
        </form>
      </section>

      <section className="restaurant-section" aria-labelledby="restaurants-title">
        <div className="section-heading">
          <h2 id="restaurants-title">{query || locality ? "Search results" : "Around Bengaluru"}</h2>
          <span role="status">{matches.length} {matches.length === 1 ? "place" : "places"}</span>
        </div>
        {matches.length ? (
          <div className="restaurant-grid">
            {matches.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} />)}
          </div>
        ) : (
          <p className="service-message">
            {restaurants.length ? "No matching places. Try a different search or neighbourhood." : "No places in the catalog yet."}
          </p>
        )}
      </section>
    </>
  );
}
