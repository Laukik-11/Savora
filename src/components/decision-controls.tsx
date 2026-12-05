"use client";

import { useRef, useState, useTransition } from "react";
import { chooseRestaurant } from "@/app/recommend/decision-actions";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { experienceLabels, revisitLabels, standoutLabels } from "@/lib/visit-labels";
import type { SavedPlace } from "@shared/library";
import type { Recommendation } from "@shared/recommendation";

export const decisionButton = "w-fit border border-outline bg-surface px-3 py-2 text-sm font-bold aria-pressed:border-accent aria-pressed:bg-soft disabled:opacity-60";

export function PlanButton({ restaurantId, disabled }: { restaurantId: string; disabled?: boolean }) {
  const [pending, transition] = useTransition();
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const request = useRef<string>(null);
  const busy = useRef(false);

  function plan() {
    if (busy.current) return;
    busy.current = true;
    const id = request.current ??= crypto.randomUUID();
    setMessage("");
    transition(async () => {
      try {
        const result = await chooseRestaurant(restaurantId, id);
        if (result.error) return setMessage(result.error);
        setSaved(true);
      } catch {
        setMessage("Couldn’t save your plan. Try again shortly.");
      } finally {
        busy.current = false;
      }
    });
  }

  return <div className="grid gap-2">
    {saved ? <p role="status" className="font-bold">Dining plan saved. Savora will ask later if you went.</p> :
      <button type="button" className={decisionButton} disabled={pending || disabled} onClick={plan}>
        {pending ? "Saving plan…" : "Let’s go here"}
      </button>}
    {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
  </div>;
}

export function SelectedRecommendation({ item, playlists, next, disabled }: {
  item: Recommendation;
  playlists: { id: string; name: string }[];
  next: () => void;
  disabled: boolean;
}) {
  const [planId, setPlanId] = useState<string>();
  return <section aria-label="Savora’s pick" className="grid gap-3 border-2 border-ink bg-highlight p-4">
    <div>
      <p className="text-sm font-bold text-accent">Savora’s pick</p>
      <h2 className="text-2xl font-bold">{item.restaurant.name}</h2>
      <p className="text-sm text-muted">{[item.restaurant.location.locality, item.restaurant.location.city].filter(Boolean).join(", ") || "Area unavailable"}</p>
    </div>
    <ul className="list-disc space-y-1 pl-5 text-sm" aria-label="Why this pick">
      {item.reasons.map(reason => <li key={reason}>{reason}</li>)}
      {item.distanceKm !== undefined && <li>{item.distanceKm.toFixed(1)} km away in a straight line</li>}
    </ul>
    {item.external && <GeoapifyCredit />}
    <div className="flex flex-wrap items-start gap-2">
      {item.external ? <button type="button" className={decisionButton} disabled={disabled || Boolean(planId)}
        onClick={() => setPlanId(crypto.randomUUID())}>Let’s go here</button> :
        <PlanButton restaurantId={item.restaurant.id} disabled={disabled} />}
      <button type="button" className={decisionButton} disabled={disabled} onClick={next}>Suggest another</button>
    </div>
    {item.external && planId && <div className="grid gap-2 border-t border-outline pt-3">
      <h3 className="font-bold">Review this outlet before saving your plan</h3>
      <RestaurantEditor external={item.external} playlists={playlists} planId={planId} />
    </div>}
  </section>;
}

export function RecommendationComparison({ items, saved }: { items: Recommendation[]; saved: Map<string, SavedPlace> }) {
  return <section aria-label="Restaurant comparison" className="grid gap-3 border border-outline bg-soft p-4">
    <h2 className="text-xl font-bold">Compare places</h2>
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(({ key, restaurant, distanceKm, reasons, external }) => {
        const place = external ? undefined : saved.get(restaurant.id);
        const visits = place?.visits ?? [];
        const feedback = visits.find(visit => visit.experience || visit.revisit || visit.standouts.length || visit.feedback);
        const lastVisit = visits[0];
        return <article key={key} className="grid content-start gap-2 border border-outline bg-surface p-3">
          <h3 className="font-bold">{restaurant.name}</h3>
          <p className="text-xs text-muted">{[restaurant.location.locality, restaurant.location.city].filter(Boolean).join(", ") || "Area unavailable"}</p>
          <dl className="grid gap-2 text-sm">
            <div><dt className="font-bold">Cuisine</dt><dd>{restaurant.cuisines.join(", ") || "Unavailable"}</dd></div>
            <div><dt className="font-bold">Category</dt><dd>{restaurant.type || "Unavailable"}</dd></div>
            <div><dt className="font-bold">Distance</dt><dd>{distanceKm === undefined ? "Unavailable" : `${distanceKm.toFixed(1)} km straight-line`}</dd></div>
            <div><dt className="font-bold">Library</dt><dd>{place?.isSaved ? "Saved" : "Unsaved"}</dd></div>
            <div><dt className="font-bold">Personal rating</dt><dd>{place?.rating == null ? "Unrated" : `${place.rating}/5`}</dd></div>
            <div><dt className="font-bold">Visits</dt><dd>{lastVisit ? `${visits.length} · ${lastVisit.confirmedAt
              ? `Last on ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(lastVisit.confirmedAt))}` : "Date unknown"}` : "None recorded"}</dd></div>
            <div><dt className="font-bold">Latest experience feedback</dt><dd className="wrap-anywhere">{feedback ? [
              feedback.experience && experienceLabels[feedback.experience],
              feedback.revisit && `Would return: ${revisitLabels[feedback.revisit]}`,
              feedback.standouts.length > 0 && feedback.standouts.map(value => standoutLabels[value]).join(", "),
              feedback.feedback,
            ].filter(Boolean).join(" · ") : "Unavailable"}</dd></div>
          </dl>
          <ul aria-label="Recommendation reasons" className="list-disc pl-5 text-sm">{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
          {external && <GeoapifyCredit />}
        </article>;
      })}
    </div>
  </section>;
}
