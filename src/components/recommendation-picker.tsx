"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { MapPin, Sparkles } from "lucide-react";
import { getRecommendations } from "@/app/recommend/actions";
import { RestaurantCard } from "@/components/restaurant-card";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import { decisionButton, RecommendationComparison, SelectedRecommendation } from "@/components/decision-controls";
import type { SavedPlace } from "@shared/library";
import type { RecommendationQuery, RecommendationResult } from "@shared/recommendation";
import { pickRecommendation } from "@shared/selection";
import { EmptyState, LoadingCards } from "@/components/page-intro";
import { FoodArt, categoryArt } from "@/components/food-art";

const field = "field mt-1";
const primary = "button button-primary w-fit";

export function RecommendationPicker({ cuisines, places, playlists, initial, initialQuery, initialPick, nearbyEntry }: {
  cuisines: string[];
  places: SavedPlace[];
  playlists: { id: string; name: string }[];
  initial?: { result?: RecommendationResult; error: string };
  initialQuery: RecommendationQuery;
  initialPick?: string;
  nearbyEntry: boolean;
}) {
  const [nearby, setNearby] = useState<RecommendationQuery["nearby"]>();
  const [locationMessage, setLocationMessage] = useState("");
  const [pending, transition] = useTransition();
  const [result, setResult] = useState(initial?.result);
  const [error, setError] = useState(initial?.error ?? "");
  const [hidden, setHidden] = useState<string[]>([]);
  const [comparison, setComparison] = useState<string[]>([]);
  const [selected, setSelected] = useState(initialPick);
  const [decisionMessage, setDecisionMessage] = useState("");
  const [refinement, setRefinement] = useState(initialQuery.avoidCuisine ? `A different cuisine from ${initialQuery.avoidCuisine}` : "");
  const form = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const locating = useRef(false);
  const used = useRef(new Set(initialPick ? [initialPick] : []));
  const [lastQuery, setLastQuery] = useState(initial?.result ? initialQuery : undefined);
  const saved = new Map(places.flatMap(place => place.restaurantId ? [[place.restaurantId, place] as const] : []));
  const visible = result?.recommendations.filter(item => !hidden.includes(item.key) &&
    (item.external || saved.get(item.restaurant.id)?.reaction !== "DISLIKE")) ?? [];
  const pick = visible.find(item => item.key === selected);
  const compared = visible.filter(item => comparison.includes(item.key));

  function clearResults() {
    setResult(undefined);
    setHidden([]);
    setComparison([]);
    setSelected(undefined);
    setDecisionMessage("");
    setRefinement("");
    setError("");
    used.current.clear();
    setLastQuery(undefined);
  }

  function locate() {
    if (locating.current) return;
    if (!navigator.geolocation) {
      setLocationMessage("Location isn’t available in this browser. You can still select a city or neighbourhood.");
      return;
    }
    locating.current = true;
    setLocationMessage("Requesting location…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      locating.current = false;
      setNearby({ latitude: coords.latitude, longitude: coords.longitude });
      setLocationMessage("Location ready. Choose a maximum distance if you want.");
    }, () => {
      locating.current = false;
      setLocationMessage("Couldn’t get your location. Try a city or neighbourhood instead.");
    },
    { timeout: 5000, maximumAge: 60_000 });
  }

  function readQuery(): RecommendationQuery {
    if (!form.current) return {};
    const values = new FormData(form.current);
    const text = (key: string) => String(values.get(key) ?? "").trim() || undefined;
    const number = (key: string) => text(key) ? Number(text(key)) : undefined;
    const mode = text("mode");
    return {
      cuisine: text("cuisine"), craving: text("craving"), occasion: text("occasion"),
      city: text("city"), locality: text("locality"), budget: number("budget"),
      nearby, maxDistanceKm: nearby ? number("maxDistanceKm") : undefined,
      mode: mode === "explore" || mode === "revisit" || mode === "favourites" ? mode : "mix",
      includeExternal: values.has("includeExternal"),
    };
  }

  function search(query: RecommendationQuery, exclude: string[], label: string, startOver = false) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    setDecisionMessage("");
    transition(async () => {
      try {
        const response = await getRecommendations({ ...query, exclude: exclude.slice(-100) });
        if (response.result) {
          setLastQuery(query);
          setResult(response.result);
          setHidden(exclude);
          setSelected(undefined);
          setComparison([]);
          setRefinement(label);
          if (startOver) used.current.clear();
        }
        setError(response.error && `${response.error}${result ? " Your previous results are still shown." : ""}`);
      } catch {
        setError("Couldn’t load recommendations. Try again shortly.");
      } finally {
        busy.current = false;
      }
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search(readQuery(), [], "", true);
  }

  function refine(change: Partial<RecommendationQuery>, label: string) {
    if (lastQuery) search({ ...lastQuery, ...change }, hidden, label);
  }

  function choose(surprise = false) {
    if (busy.current) return;
    const draw = surprise ? crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 : undefined;
    const item = pickRecommendation(visible, used.current, draw);
    if (!item) {
      setDecisionMessage("You’ve seen every pick from this shortlist. Show other suggestions or change your filters.");
      return;
    }
    used.current.add(item.key);
    setSelected(item.key);
    setDecisionMessage("");
  }

  function dismiss(key: string) {
    setHidden(previous => [...new Set([...previous, key])]);
    setComparison(previous => previous.filter(value => value !== key));
    if (selected === key) setSelected(undefined);
    setDecisionMessage("");
  }

  const referenceCuisine = pick?.restaurant.cuisines[0] ?? lastQuery?.cuisine ?? visible.find(item => item.restaurant.cuisines.length)?.restaurant.cuisines[0];
  const distanceToMatch = pick?.distanceKm ?? Math.max(0, ...visible.map(item => item.distanceKm ?? 0));
  const maxDistance = lastQuery?.maxDistanceKm;
  const baseline = Math.min(maxDistance ?? Infinity, distanceToMatch || Infinity);
  const tighterDistance = Math.max(0.1, Number.isFinite(baseline) ? Math.floor((baseline - 0.001) * 10) / 10 : 3);

  return (
    <>
      <form ref={form} onSubmit={submit} className="panel grid gap-4 p-4 sm:p-5">
        <fieldset disabled={pending} className="grid min-w-0 gap-3">
          <button type="submit" className={primary}><Sparkles size={18} aria-hidden="true" />{pending ? "Finding places…" : "Recommend something for me"}</button>
          <details className="rounded-xl border border-outline px-3 py-1.5 sm:px-4" open={nearbyEntry || undefined}>
            <summary className="min-h-11 content-center text-sm font-bold">What are you in the mood for? (optional)</summary>
            <div className="mt-2 grid gap-3 text-sm font-semibold sm:grid-cols-2 lg:grid-cols-4">
              <label>Craving<input className={field} name="craving" placeholder="Biryani, pastry, coffee" maxLength={120} /></label>
              <label>Cuisine<select className={field} name="cuisine" defaultValue={initialQuery.cuisine ?? ""}>
                <option value="">Any cuisine</option>
                {cuisines.map(cuisine => <option key={cuisine}>{cuisine}</option>)}
              </select></label>
              <label>Occasion<input className={field} name="occasion" placeholder="Outdoor seating, date night…" maxLength={120} /></label>
              <label>Budget per person (₹)<input className={field} name="budget" type="number" min={1} max={100000} placeholder="Prices may be unavailable" /></label>
              <label>City<input className={field} name="city" defaultValue={initialQuery.city} placeholder="Bengaluru" maxLength={120} /></label>
              <label>Neighbourhood<input className={field} name="locality" defaultValue={initialQuery.locality} placeholder="Indiranagar" maxLength={120} /></label>
              <label>Suggest<select className={field} name="mode" defaultValue={initialQuery.mode ?? "mix"}>
                <option value="mix">A mix of new and familiar</option>
                <option value="explore">Places I haven’t visited</option>
                <option value="revisit">Places I’d revisit</option>
                <option value="favourites">My favourites</option>
              </select></label>
              <label>Maximum distance (km)<input className={field} name="maxDistanceKm" type="number" min={0.1}
                max={100} step={0.1} defaultValue={nearbyEntry ? 3 : undefined} placeholder={nearby ? "No limit" : "Use your location first"} disabled={!nearby} /></label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              {nearby ? <button type="button" className="font-bold text-accent" onClick={() => {
                setNearby(undefined);
                setLocationMessage("");
                if (lastQuery?.nearby) clearResults();
              }}>Clear location</button> : (
                <button type="button" className="button" onClick={locate}><MapPin size={17} aria-hidden="true" /> Use my location</button>
              )}
              <label className="text-sm"><input type="checkbox" name="includeExternal" /> Include Geoapify when an area or location is set</label>
            </div>
            {locationMessage && <p role="status" className="mt-2 mb-2 text-sm">{locationMessage}</p>}
            {nearbyEntry && nearby && <button type="submit" className="button button-primary mb-2">Find nearby places</button>}
          </details>
        </fieldset>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {pending && !result && <LoadingCards label="Finding recommendations…" />}
      {result && (
        <section aria-label="Your recommendations" aria-busy={pending} className="appear grid gap-3">
          {refinement && <p role="status" className="text-sm font-bold">{refinement}</p>}
          {result.warnings.map(warning => <p className="text-sm text-muted" key={warning}>{warning}</p>)}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Decision mode">
            <button type="button" className={decisionButton} disabled={pending || !visible.length} onClick={() => choose()}>Pick for me</button>
            <button type="button" className={decisionButton} disabled={pending || !visible.length} onClick={() => choose(true)}>Surprise me</button>
            <button type="button" className={decisionButton} title={lastQuery?.nearby ? undefined : "Use your location to narrow by distance"}
              disabled={pending || !lastQuery?.nearby || baseline <= 0.1}
              onClick={() => refine({ maxDistanceKm: tighterDistance }, `Within ${tighterDistance} km · straight-line distance`)}>Something closer</button>
            <button type="button" className={decisionButton} disabled={pending} onClick={() => refine({ mode: "explore" }, "Places with no recorded visit")}>Somewhere new</button>
            <button type="button" className={decisionButton} disabled={pending} onClick={() => refine({ mode: "favourites" }, "Your favourites")}>My favourites</button>
            <button type="button" className={decisionButton} disabled={pending || !referenceCuisine}
              onClick={() => refine({ cuisine: undefined, avoidCuisine: referenceCuisine }, `A different cuisine from ${referenceCuisine}`)}>Different cuisine</button>
          </div>
          {decisionMessage && <p role="status" className="text-sm">{decisionMessage}</p>}
          {pick && <SelectedRecommendation key={pick.key} item={pick} playlists={playlists} disabled={pending} next={() => choose()} />}
          {compared.length > 0 && <RecommendationComparison items={compared} saved={saved} />}
          {!visible.length && <EmptyState title="No more matches"><p>Try changing your filters or showing dismissed places again.</p></EmptyState>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map(item => {
              const place = item.external ? undefined : saved.get(item.restaurant.id);
              return (
                <div key={item.key} className="grid min-w-0 content-start gap-2">
                  {item.external ? (
                    <article className="panel grid content-start gap-2 p-4">
                      <div className="grid h-26 justify-center rounded-xl bg-subtle"><FoodArt art={categoryArt(item.restaurant.type, item.restaurant.cuisines)} className="h-26 w-34" /></div>
                      <h2 className="text-xl leading-tight font-bold tracking-tight wrap-anywhere">{item.restaurant.name}</h2>
                      <p className="text-sm">{item.restaurant.location.address || item.restaurant.location.locality}</p>
                      <ul className="grid gap-1 rounded-xl bg-subtle p-2.5 text-sm" aria-label="Why this place">
                        {item.reasons.map(reason => <li key={reason}>{reason}</li>)}
                        {item.distanceKm !== undefined && <li>{item.distanceKm.toFixed(1)} km straight-line distance</li>}
                      </ul>
                      <GeoapifyCredit />
                      <details>
                        <summary className="cursor-pointer font-bold text-accent">Review and import</summary>
                        <RestaurantEditor external={item.external} playlists={playlists} />
                      </details>
                    </article>
                  ) : <RestaurantCard restaurant={item.restaurant} signals={place} placeId={place?.id} savedNote={place?.isSaved ? place.note : undefined}
                    reasons={item.reasons} distanceKm={item.distanceKm} />}
                  <div className="flex flex-wrap gap-2 px-1">
                    <button type="button" className={decisionButton} aria-pressed={comparison.includes(item.key)}
                      disabled={pending || (compared.length >= 3 && !comparison.includes(item.key))}
                      onClick={() => setComparison(previous => previous.includes(item.key) ? previous.filter(key => key !== item.key) : [...previous.filter(key => visible.some(entry => entry.key === key)), item.key])}>
                      Compare <span className="sr-only">{item.restaurant.name}</span>
                    </button>
                    <button type="button" disabled={pending} className="min-h-11 px-2 text-sm text-muted underline-offset-4 hover:underline" onClick={() => dismiss(item.key)}>Dismiss suggestion</button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primary} disabled={pending} onClick={() => lastQuery && search(lastQuery,
              [...new Set([...hidden, ...visible.map(item => item.key)])], refinement)}>Show other suggestions</button>
            {hidden.length > 0 && <button type="button" className="font-bold text-accent" disabled={pending}
              onClick={() => lastQuery && search(lastQuery, [], refinement, true)}>Show dismissed places again</button>}
          </div>
        </section>
      )}
    </>
  );
}
