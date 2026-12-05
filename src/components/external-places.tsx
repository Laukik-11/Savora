"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import type { ExternalPlace, ExternalSearch } from "@shared/external-place";
import { enrichFromExternal, searchExternalPlaces } from "@/app/places/actions";
import { LibraryForm } from "@/components/library-form";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import { PlaceMap } from "@/components/place-map";
import { RestaurantEditor } from "@/components/restaurant-editor";

const field = "w-full border border-outline bg-surface px-3 py-2";
const button = "w-fit border border-ink bg-accent px-3 py-2 font-bold text-surface disabled:opacity-60";

export function ExternalPlaces({ defaultName, city = "Bengaluru", locality, restaurantId, playlists = [] }: {
  defaultName?: string;
  city?: string;
  locality?: string;
  restaurantId?: string;
  playlists?: { id: string; name: string }[];
}) {
  const [nearby, setNearby] = useState<ExternalSearch["nearby"]>();
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");
  const [results, setResults] = useState<ExternalPlace[] | null>(null);
  const [chosen, setChosen] = useState<ExternalPlace>();
  const [map, setMap] = useState(false);
  const [pending, startTransition] = useTransition();

  function useLocation() {
    if (!navigator.geolocation) {
      setLocation("Location is unavailable in this browser. Search by city instead.");
      return;
    }
    setLocation("Requesting location…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setNearby({ latitude: coords.latitude, longitude: coords.longitude });
      setLocation("Location ready. Search to find places within 3 km.");
    }, () => {
      setLocation("Couldn’t access location. Search by city instead.");
    }, { timeout: 5000, maximumAge: 60_000 });
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const value = (field: string) => String(form.get(field) ?? "").trim();
    setChosen(undefined);
    setError("");
    setMap(false);
    startTransition(async () => {
      const response = await searchExternalPlaces({
        name: value("name") || undefined, city: nearby ? undefined : value("city"), locality: value("locality") || undefined, nearby,
      });
      setError(response.error);
      setResults(response.places);
    });
  }

  const pins = results?.flatMap(place => place.latitude !== null && place.longitude !== null ? [{
    name: place.name, locality: place.locality, latitude: place.latitude, longitude: place.longitude,
  }] : []) ?? [];

  return (
    <section className="grid gap-3">
      <form onSubmit={search} className="grid gap-3">
        <fieldset disabled={pending} className="grid min-w-0 gap-3">
          <label>Place name (optional)<input className={field} name="name" maxLength={120} defaultValue={defaultName} /></label>
          <div className="grid gap-2 sm:grid-cols-2">
            <label>City<input className={field} name="city" maxLength={120} defaultValue={city} disabled={Boolean(nearby)} required={!nearby} /></label>
            <label>Neighbourhood<input className={field} name="locality" maxLength={120} defaultValue={locality} disabled={Boolean(nearby)} /></label>
          </div>
          {!restaurantId && <p className="text-sm text-muted">Nearby search sends your coordinates to Geoapify to find places within 3 km.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={button}>{pending ? "Searching…" : "Search outside Savora"}</button>
            {!restaurantId && (nearby ? <button type="button" className="font-bold text-accent" onClick={() => {
              setNearby(undefined);
              setLocation("");
            }}>Search by city instead</button> : (
              <button type="button" className="font-bold text-accent" onClick={useLocation}>Use my location</button>
            ))}
          </div>
          {location && <p role="status" className="text-sm">{location}</p>}
        </fieldset>
      </form>
      <GeoapifyCredit />
      {error && <p role="alert" className="text-sm">{error}</p>}
      {!error && results?.length === 0 && <p role="status">No matching outlets. Try another search or add the place manually.</p>}
      {!error && results && results.length > 0 && (
        <>
          <button type="button" className="w-fit font-bold text-accent" aria-expanded={map} onClick={() => setMap(!map)}>
            {map ? "Hide results map" : "Show results on map"}
          </button>
          {map && <PlaceMap places={pins} />}
          <ul className="grid gap-2">
            {results.map(place => (
              <li key={place.providerPlaceId} className="grid gap-1 border border-outline p-3">
                <strong>{place.name}</strong>
                <p className="text-sm">{place.type} · {place.address || [place.locality, place.city].filter(Boolean).join(", ")}</p>
                {place.cuisines.length > 0 && <p className="text-sm">{place.cuisines.join(", ")}</p>}
                {place.distanceMeters !== undefined && <p className="text-sm">{(place.distanceMeters / 1000).toFixed(1)} km straight-line distance</p>}
                {place.website && <a href={place.website} className="w-fit text-sm text-accent underline">Website</a>}
                {place.existingRestaurantId && place.existingRestaurantId !== restaurantId ? (
                  <Link className="w-fit font-bold text-accent" href={`/places/${encodeURIComponent(place.existingRestaurantId)}`}>Open existing outlet</Link>
                ) : (
                  <button type="button" className="w-fit font-bold text-accent" aria-pressed={chosen?.providerPlaceId === place.providerPlaceId}
                    onClick={() => setChosen(place)}>{restaurantId ? "Review missing fields" : "Review for import"}</button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {chosen && <section className="grid gap-3 border border-outline bg-surface p-4" key={chosen.providerPlaceId}>
        <h2 className="text-xl font-bold">{restaurantId ? `Use available details from ${chosen.name}?` : `Review ${chosen.name}`}</h2>
        {restaurantId ? (
          <LibraryForm action={enrichFromExternal} label="Fill missing information">
            <p className="text-sm">Existing details and personal notes stay as entered. Verify this is the same physical outlet.</p>
            <p className="text-sm">Available from this listing: {[chosen.address && "address", chosen.locality && "neighbourhood",
              chosen.cuisines.length && "cuisines", chosen.latitude !== null && "coordinates", chosen.website && "website"]
              .filter(Boolean).join(", ") || "no additional details"}.</p>
            <input type="hidden" name="id" value={restaurantId} />
            <input type="hidden" name="providerPlaceId" value={chosen.providerPlaceId} />
          </LibraryForm>
        ) : <RestaurantEditor external={chosen} playlists={playlists} />}
      </section>}
    </section>
  );
}
