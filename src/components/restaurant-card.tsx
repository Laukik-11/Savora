import type { Restaurant } from "@/types/restaurant";
import { LibraryForm } from "@/components/library-form";
import { savePlace } from "@/app/saved/actions";

type RestaurantCardProps = {
  restaurant: Restaurant;
  savedNote?: string | null;
  matchingNote?: string;
};

export function RestaurantCard({ restaurant, savedNote, matchingNote }: RestaurantCardProps) {
  return (
    <article className="border border-outline bg-surface p-5" aria-labelledby={`name-${restaurant.id}`}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-accent">{restaurant.type}</span>
        <span className="bg-soft px-2 py-1 text-xs">{restaurant.location.locality}</span>
      </div>

      <h3 className="text-2xl tracking-[-0.035em]" id={`name-${restaurant.id}`}>{restaurant.name}</h3>
      <p className="mt-1 text-sm text-muted">
        {restaurant.location.locality}, {restaurant.location.city}
      </p>
      <p className="mt-3 leading-relaxed">{restaurant.description}</p>
      {matchingNote && <p className="mt-2 border-l-2 border-accent pl-2 text-sm wrap-break-word">
        <strong>Matching note</strong> · {matchingNote}
      </p>}
      {restaurant.listingUrl ? (
        <a className="mt-2 inline-block text-sm font-bold text-accent underline" href={restaurant.listingUrl}>Listing source</a>
      ) : <p className="mt-2 text-xs text-muted">Sample listing</p>}

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Cuisines">
        {restaurant.cuisines.map((cuisine) => (
          <li className="border border-outline px-2 py-1 text-xs" key={cuisine}>{cuisine}</li>
        ))}
      </ul>
      <details className="mt-4 border-t border-outline pt-3">
        <summary className="w-fit cursor-pointer font-bold text-accent">{savedNote !== undefined ? "From your saves · Edit note" : "Save place"}</summary>
        <div className="mt-2">
          <LibraryForm action={savePlace} label="Save place">
            <input type="hidden" name="restaurantId" value={restaurant.id} />
            <label className="grid gap-1 text-sm">
              Why save it? (optional)
              <input className="border border-outline px-3 py-2" name="note" maxLength={500} defaultValue={savedNote ?? ""} />
            </label>
          </LibraryForm>
        </div>
      </details>
    </article>
  );
}
