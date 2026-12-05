import { ArrowUpRight, MapPin } from "lucide-react";
import Link from "next/link";
import { BookmarkButton } from "@/components/bookmark-button";
import { Sparkle } from "@/components/brand";
import { FoodArt, categoryArt } from "@/components/food-art";
import { LibraryForm } from "@/components/library-form";
import { savePlace } from "@/app/saved/actions";
import { VisitSignals } from "@/components/visit-signals";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import type { Restaurant } from "@shared/restaurant";
import type { PersonalSignals } from "@shared/visit";

type RestaurantCardProps = {
  restaurant: Restaurant;
  savedNote?: string | null;
  placeId?: string;
  matchingNote?: string;
  detail?: boolean;
  signals?: PersonalSignals;
  feedbackId?: string;
  reasons?: string[];
  distanceKm?: number;
};

export function RestaurantCard({ restaurant, savedNote, placeId, matchingNote, detail, signals, feedbackId, reasons, distanceKm }: RestaurantCardProps) {
  const titleId = `name-${restaurant.id}`;
  const current = savedNote !== undefined;
  const area = [restaurant.location.locality, restaurant.location.city].filter(Boolean).join(", ");
  const art = categoryArt(restaurant.type, restaurant.cuisines);
  const href = `/places/${encodeURIComponent(restaurant.id)}`;
  const actions = <VisitSignals key={feedbackId} restaurantId={restaurant.id} signals={signals} history={detail} feedbackId={feedbackId} />;

  return (
    <article className={`panel grid overflow-visible ${detail ? "" : "content-start"}`} aria-labelledby={titleId}>
      <div className={`relative isolate overflow-visible ${detail ? "grid min-h-43 items-end rounded-t-card bg-highlight p-5 sm:min-h-63 sm:p-8" : "h-29 rounded-t-card bg-subtle sm:h-32"}`}>
        <FoodArt art={art} className={`pointer-events-none absolute -z-10 ${detail ? "right-11 bottom-0 w-[37%] max-w-66 opacity-65 sm:right-9 sm:opacity-100" : "top-1 left-1/2 h-[96%] w-[66%] max-w-46 -translate-x-1/2"}`} />
        <div className="absolute top-2.5 right-2.5 z-10 sm:top-3 sm:right-3">
          <BookmarkButton restaurantId={restaurant.id} name={restaurant.name} placeId={placeId} bookmarked={current} />
        </div>
        {restaurant.isIllustrative && <span className="chip absolute top-3 left-3 bg-surface">Sample listing</span>}
        {detail && <h1 className="text-display z-10 max-w-[80%] wrap-anywhere sm:max-w-[67%]" id={titleId}>{restaurant.name}</h1>}
      </div>
      <div className={`grid min-w-0 content-start gap-2.5 ${detail ? "p-5 sm:gap-4 sm:p-8" : "p-3.5 sm:p-4"}`}>
        {!detail && <h3 className="text-xl leading-tight font-bold tracking-tight wrap-anywhere" id={titleId}>
          <Link href={href} className="inline-flex items-baseline gap-1.5 hover:underline">{restaurant.name}<ArrowUpRight size={15} className="shrink-0 self-center" aria-hidden="true" /></Link>
        </h3>}
        {(area || distanceKm !== undefined) && <p className="flex items-start gap-1.5 text-sm text-muted">
          <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{area}{distanceKm !== undefined && <>{area && " · "}{distanceKm.toFixed(1)} km straight-line distance</>}</span>
        </p>}
        {detail && restaurant.location.address && <p className="text-sm text-muted">{restaurant.location.address}</p>}
        <ul className="flex flex-wrap gap-1.5" aria-label="Category and cuisines">
          {restaurant.type && <li className="chip">{restaurant.type}</li>}
          {(detail ? restaurant.cuisines : restaurant.cuisines.slice(0, 2)).map(cuisine => <li className="chip bg-lavender/55" key={cuisine}>{cuisine}</li>)}
        </ul>
        {reasons && <div className="grid gap-1 rounded-xl bg-subtle px-2.5 py-2 text-sm" aria-label="Why this place">
          <p className="flex items-center gap-1.5 font-bold"><Sparkle size={15} className="text-accent" /> Why it fits</p>
          <ul className="grid gap-0.5 text-muted">{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
        </div>}
        {detail && restaurant.description && <p className="max-w-prose leading-relaxed">{restaurant.description}</p>}
        {matchingNote && <p className="rounded-lg bg-subtle px-3 py-2 text-sm wrap-break-word"><strong>Matching note</strong> · {matchingNote}</p>}
        {detail && <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {restaurant.listingUrl && <a className="text-link" href={restaurant.listingUrl}>Listing source</a>}
          {restaurant.website && <a className="text-link" href={restaurant.website}>Restaurant website</a>}
          {restaurant.externalProvider && <GeoapifyCredit />}
        </div>}
        {!detail && restaurant.externalProvider && <GeoapifyCredit />}
        {detail ? <div className="border-t border-outline pt-3">{actions}</div> : <details>
          <summary className="min-h-11 content-center text-sm font-bold text-accent">Reactions &amp; visits{Boolean(signals?.visits.length) && " · Visited"}</summary>
          {actions}
        </details>}
        {detail && <details className="border-t border-outline pt-2">
          <summary className="min-h-11 w-fit content-center font-bold text-accent">{current ? "From your saves · Edit note" : "Save place"}</summary>
          <LibraryForm action={savePlace} label="Save place">
            <input type="hidden" name="restaurantId" value={restaurant.id} />
            <label className="grid gap-1 text-sm">Why save it? (optional)
              <input className="field" name="note" maxLength={500} defaultValue={savedNote ?? ""} />
            </label>
            <label className="grid gap-1 text-sm">Original link (optional)
              <input className="field" name="sourceUrl" type="url" maxLength={2048} />
            </label>
          </LibraryForm>
        </details>}
      </div>
    </article>
  );
}
