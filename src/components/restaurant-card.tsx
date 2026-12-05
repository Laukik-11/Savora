import type { Restaurant } from "@shared/restaurant";
import { LibraryForm } from "@/components/library-form";
import { savePlace } from "@/app/saved/actions";
import Link from "next/link";
import { VisitSignals } from "@/components/visit-signals";
import type { PersonalSignals } from "@shared/visit";
import { GeoapifyCredit } from "@/components/geoapify-credit";

type RestaurantCardProps = {
  restaurant: Restaurant;
  savedNote?: string | null;
  matchingNote?: string;
  detail?: boolean;
  signals?: PersonalSignals;
  feedbackId?: string;
};

export function RestaurantCard({ restaurant, savedNote, matchingNote, detail, signals, feedbackId }: RestaurantCardProps) {
  return (
    <article className="border border-outline bg-surface p-5" aria-labelledby={`name-${restaurant.id}`}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-accent">{restaurant.type}</span>
        {restaurant.isIllustrative && <span className="text-xs text-muted">Sample listing</span>}
        <span className="bg-soft px-2 py-1 text-xs">{restaurant.location.locality}</span>
      </div>

      {detail ? <h1 className="text-display" id={`name-${restaurant.id}`}>{restaurant.name}</h1> : (
        <h3 className="text-2xl tracking-[-0.035em]" id={`name-${restaurant.id}`}>
          <Link href={`/places/${encodeURIComponent(restaurant.id)}`} className="hover:underline">{restaurant.name}</Link>
        </h3>
      )}
      <p className="mt-1 text-sm text-muted">
        {restaurant.location.locality}, {restaurant.location.city}
      </p>
      {detail && <p className="mt-1 text-sm text-muted">{restaurant.location.address}</p>}
      <p className="mt-3 leading-relaxed">{restaurant.description}</p>
      {matchingNote && <p className="mt-2 border-l-2 border-accent pl-2 text-sm wrap-break-word">
        <strong>Matching note</strong> · {matchingNote}
      </p>}
      {restaurant.listingUrl ? (
        <a className="mt-2 inline-block text-sm font-bold text-accent underline" href={restaurant.listingUrl}>Listing source</a>
      ) : null}
      {restaurant.website && <p className="mt-2 text-sm"><a className="font-bold text-accent underline" href={restaurant.website}>Restaurant website</a></p>}
      {restaurant.externalProvider && <div className="mt-2"><GeoapifyCredit /></div>}

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Cuisines">
        {restaurant.cuisines.map((cuisine) => (
          <li className="border border-outline px-2 py-1 text-xs" key={cuisine}>{cuisine}</li>
        ))}
      </ul>
      <div className="mt-4"><VisitSignals key={feedbackId} restaurantId={restaurant.id} signals={signals} history={detail} feedbackId={feedbackId} /></div>
      <details className="mt-4 border-t border-outline pt-3">
        <summary className="w-fit cursor-pointer font-bold text-accent">{savedNote !== undefined ? "From your saves · Edit note" : "Save place"}</summary>
        <div className="mt-2">
          <LibraryForm action={savePlace} label="Save place">
            <input type="hidden" name="restaurantId" value={restaurant.id} />
            <label className="grid gap-1 text-sm">
              Why save it? (optional)
              <input className="border border-outline px-3 py-2" name="note" maxLength={500} defaultValue={savedNote ?? ""} />
            </label>
            {detail && <label className="grid gap-1 text-sm">
              Original link (optional)
              <input className="border border-outline px-3 py-2" name="sourceUrl" type="url" maxLength={2048} />
            </label>}
          </LibraryForm>
        </div>
      </details>
    </article>
  );
}
