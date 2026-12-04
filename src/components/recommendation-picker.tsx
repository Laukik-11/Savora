"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { manageLibrary } from "@/app/saved/actions";
import { LibraryForm } from "@/components/library-form";
import { getRecommendations } from "@/app/recommend/actions";
import { RestaurantCard } from "@/components/restaurant-card";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import type { SavedPlace } from "@shared/library";
import type { RecommendationQuery, RecommendationResult } from "@shared/recommendation";

const field = "w-full border border-outline bg-surface px-3 py-2";
const primary = "w-fit border border-ink bg-accent px-3 py-2 font-bold text-surface disabled:opacity-60";

export function RecommendationPicker({ cuisines, places, playlists }: {
  cuisines: string[];
  places: SavedPlace[];
  playlists: { id: string; name: string }[];
}) {
  const [nearby, setNearby] = useState<RecommendationQuery["nearby"]>();
  const [locationMessage, setLocationMessage] = useState("");
  const [pending, transition] = useTransition();
  const [result, setResult] = useState<RecommendationResult>();
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const saved = new Map(places.map(place => [place.restaurantId, place]));

  function locate() {
    if (!navigator.geolocation) {
      setLocationMessage("Location isn’t available in this browser. You can still select a city or neighbourhood.");
      return;
    }
    setLocationMessage("Requesting location…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setNearby({ latitude: coords.latitude, longitude: coords.longitude });
      setLocationMessage("Location ready. Choose a maximum distance if you want.");
    }, () => setLocationMessage("Couldn’t get your location. Try a city or neighbourhood instead."),
    { timeout: 5000, maximumAge: 60_000 });
  }

  function search(excludeVisible = false, reset = false) {
    if (!form.current || pending) return;
    const values = new FormData(form.current);
    const text = (key: string) => String(values.get(key) ?? "").trim() || undefined;
    const number = (key: string) => text(key) ? Number(text(key)) : undefined;
    const mode = text("mode");
    const exclude = reset ? [] : [...new Set([
      ...hidden,
      ...(excludeVisible ? result?.recommendations.map(item => item.key) ?? [] : []),
    ])].slice(-100);
    setHidden(exclude);
    setError("");
    transition(async () => {
      const response = await getRecommendations({
        cuisine: text("cuisine"), craving: text("craving"), occasion: text("occasion"),
        city: text("city"), locality: text("locality"), budget: number("budget"),
        nearby, maxDistanceKm: nearby ? number("maxDistanceKm") : undefined,
        mode: mode === "explore" || mode === "revisit" ? mode : "mix",
        includeExternal: values.has("includeExternal"), exclude,
      });
      if (response.result) setResult(response.result);
      setError(response.error);
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search();
  }

  const visible = result?.recommendations.filter(item => !hidden.includes(item.key));

  return (
    <>
      <form ref={form} onSubmit={submit} className="grid gap-4 border-2 border-ink bg-highlight p-5 shadow-panel">
        <fieldset disabled={pending} className="grid min-w-0 gap-3">
          <details>
            <summary className="cursor-pointer font-bold">What are you in the mood for? (optional)</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label>Craving<input className={field} name="craving" placeholder="Biryani, pastry, coffee" maxLength={120} /></label>
              <label>Cuisine<select className={field} name="cuisine">
                <option value="">Any cuisine</option>
                {cuisines.map(cuisine => <option key={cuisine}>{cuisine}</option>)}
              </select></label>
              <label>Occasion<input className={field} name="occasion" placeholder="Outdoor seating, date night…" maxLength={120} /></label>
              <label>Budget per person (₹)<input className={field} name="budget" type="number" min={1} max={100000} placeholder="Prices may be unavailable" /></label>
              <label>City<input className={field} name="city" placeholder="Bengaluru" maxLength={120} /></label>
              <label>Neighbourhood<input className={field} name="locality" placeholder="Indiranagar" maxLength={120} /></label>
              <label>Suggest<select className={field} name="mode" defaultValue="mix">
                <option value="mix">A mix of new and familiar</option>
                <option value="explore">Places I haven’t visited</option>
                <option value="revisit">Places I’d revisit</option>
              </select></label>
              <label>Maximum distance (km)<input className={field} name="maxDistanceKm" type="number" min={0.1}
                max={100} step={0.1} placeholder={nearby ? "No limit" : "Use your location first"} disabled={!nearby} /></label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {nearby ? <button type="button" className="font-bold text-accent" onClick={() => {
                setNearby(undefined);
                setLocationMessage("");
              }}>Clear location</button> : (
                <button type="button" className="font-bold text-accent" onClick={locate}>Use my location</button>
              )}
              <label className="text-sm"><input type="checkbox" name="includeExternal" /> Include Geoapify when an area or location is set</label>
            </div>
            {locationMessage && <p role="status" className="mt-2 text-sm">{locationMessage}</p>}
          </details>
          <button type="submit" className={primary}>{pending ? "Finding places…" : "Recommend something for me"}</button>
        </fieldset>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {result && (
        <section aria-label="Your recommendations" className="grid gap-3">
          {result.warnings.map(warning => <p className="text-sm text-muted" key={warning}>{warning}</p>)}
          {!visible?.length && <p className="border border-outline bg-surface p-4">No more matches. Try changing your filters or showing dismissed places again.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            {visible?.map(item => {
              const place = item.external ? undefined : saved.get(item.restaurant.id);
              return (
                <div key={item.key} className="grid content-start gap-2 border border-outline bg-surface p-3">
                  <ul className="grid gap-1 text-sm" aria-label="Why this place">
                    {item.reasons.map(reason => <li key={reason}>{reason}</li>)}
                    {item.distanceKm !== undefined && <li>{item.distanceKm.toFixed(1)} km straight-line distance</li>}
                  </ul>
                  {item.external ? (
                    <>
                      <h2 className="text-xl font-bold">{item.restaurant.name}</h2>
                      <p className="text-sm">{item.restaurant.location.address || item.restaurant.location.locality}</p>
                      <GeoapifyCredit />
                      <details>
                        <summary className="cursor-pointer font-bold text-accent">Review and import</summary>
                        <RestaurantEditor external={item.external} playlists={playlists} />
                      </details>
                    </>
                  ) : <RestaurantCard restaurant={item.restaurant} signals={place} savedNote={place?.isSaved ? place.note : undefined} />}
                  {place?.isSaved && <UnsaveRecommendation id={place.id} />}
                  <button type="button" className="w-fit text-sm text-muted underline" onClick={() => setHidden([...hidden, item.key])}>Dismiss suggestion</button>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primary} disabled={pending} onClick={() => search(true)}>Show other suggestions</button>
            {hidden.length > 0 && <button type="button" className="font-bold text-accent" disabled={pending} onClick={() => search(false, true)}>Show dismissed places again</button>}
          </div>
        </section>
      )}
    </>
  );
}

function UnsaveRecommendation({ id }: { id: string }) {
  return <LibraryForm action={manageLibrary} label="Unsave place">
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="operation" value="archive-place" />
  </LibraryForm>;
}
