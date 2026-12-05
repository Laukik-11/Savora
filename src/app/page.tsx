import Link from "next/link";
import { Discover } from "@/components/discover";
import { DiscoverControls } from "@/components/discover-controls";
import { RestaurantCard } from "@/components/restaurant-card";
import { getOptions, getRestaurantPage } from "@/lib/restaurants";
import { getLibrary } from "@/lib/library";
import { getDiningPrompt } from "@/lib/dining";
import { DiningFollowup } from "@/components/dining-prompt";

const filterNames = ["search", "city", "locality", "cuisine", "sort", "order", "page"] as const;

export default async function HomePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const values = await searchParams;
  const query = new URLSearchParams();
  for (const key of filterNames) {
    const value = values[key];
    if (typeof value === "string" && value.trim()) query.set(key, value.trim());
  }
  if (!query.has("sort") && typeof values.sorting === "string") {
    const [sort, order] = values.sorting.split(":");
    if (["name", "createdAt"].includes(sort) && ["asc", "desc"].includes(order)) {
      query.set("sort", sort);
      query.set("order", order);
    }
  }

  const apiQuery = new URLSearchParams(query);
  apiQuery.set("limit", "20");
  apiQuery.set("includeSavedNotes", "true");
  if (!apiQuery.has("page")) apiQuery.set("page", "1");
  const [result, library, options, diningPrompt] = await Promise.all([getRestaurantPage(apiQuery), getLibrary(), getOptions(), getDiningPrompt()]);
  const cities = [...new Set(options.locations.map(row => row.city))];
  const localities = [...new Set(options.locations
    .filter(row => !query.has("city") || row.city === query.get("city")).map(row => row.locality))];
  const savedByRestaurant = new Map(library?.places.map(place => [place.restaurantId, place]));
  const searchTerms = (query.get("search") ?? "").toLowerCase().split(/\s+/u).filter(Boolean);
  const pageUrl = (page: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    return `/?${params}`;
  };

  return (
    <div className="mx-auto w-[calc(100%-2rem)] max-w-260 sm:w-[calc(100%-3rem)]">
      <header className="flex items-center justify-between gap-4 py-5">
        <Link href="/" className="text-3xl font-extrabold tracking-[-0.07em]">
          Savora<span className="text-accent" aria-hidden="true">.</span>
        </Link>
        <nav className="flex items-center gap-3" aria-label="Main">
          <Link href="/recommend" className="font-bold text-accent">Recommend</Link>
          <Link href="/places/new" className="font-bold text-accent">Add a place</Link>
          <Link href="/saved" className="font-bold text-accent">Saved</Link>
          <span className="border border-ink bg-soft px-2.5 py-1.5 text-sm font-bold">{query.get("city") ?? "All cities"}</span>
        </nav>
      </header>
      <main>
        <DiningFollowup prompt={diningPrompt} />
        <DiscoverControls query={query.toString()} cities={cities} localities={localities} cuisines={options.cuisines} />
        {result ? (
          <section aria-labelledby="restaurants-title">
            <div className="mb-3.5 flex items-baseline justify-between gap-3">
              <h2 className="text-[clamp(22px,4vw,32px)] font-bold tracking-[-0.045em]" id="restaurants-title">
                {query.size ? "Search results" : "Discover places"}
              </h2>
              <span className="text-sm text-muted" role="status">{result.pagination.total} {result.pagination.total === 1 ? "place" : "places"}</span>
            </div>
            <Discover count={result.data.length} places={result.data.flatMap(restaurant => restaurant.coordinates ? [{
              ...restaurant.coordinates,
              name: restaurant.name,
              locality: restaurant.location.locality,
              saved: savedByRestaurant.get(restaurant.id)?.isSaved === true,
            }] : [])}>
              {result.data.length ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {result.data.map(restaurant => {
                    const place = savedByRestaurant.get(restaurant.id);
                    const notes = place?.isSaved && library ? [place.note, ...library.playlists.flatMap(playlist => playlist.entries
                      .filter(entry => entry.savedPlaceId === place.id).map(entry => entry.note))] : [];
                    const matchingNote = notes.find(note => note && searchTerms.some(term => note.toLowerCase().includes(term)));
                    return <RestaurantCard key={restaurant.id} restaurant={restaurant} signals={place} savedNote={place?.isSaved ? place.note : undefined}
                      matchingNote={matchingNote ?? undefined} />;
                  })}
                </div>
              ) : (
                <p className="border border-outline bg-surface p-5">
                  {result.pagination.total ? "No places on this page." : "No matching places. Try changing your search or filters."}
                </p>
              )}
            </Discover>
            {result.pagination.totalPages > 1 || result.pagination.page > 1 ? (
              <nav aria-label="Restaurant result pages" className="mt-5 flex flex-wrap items-center gap-4">
                {result.pagination.hasPreviousPage && (
                  <Link className="font-bold text-accent" href={pageUrl(Math.min(result.pagination.page - 1, result.pagination.totalPages))} prefetch={false}>Previous</Link>
                )}
                <span className="text-sm text-muted">Page {result.pagination.page} of {result.pagination.totalPages}</span>
                {result.pagination.hasNextPage && (
                  <Link className="font-bold text-accent" href={pageUrl(result.pagination.page + 1)} prefetch={false}>Next</Link>
                )}
                {result.pagination.page > result.pagination.totalPages && (
                  <Link className="font-bold text-accent" href={pageUrl(1)} prefetch={false}>First page</Link>
                )}
              </nav>
            ) : null}
          </section>
        ) : (
          <div className="border border-outline bg-surface p-5" role="alert">
            <p>Couldn’t load restaurants. Try refreshing the page or clearing your filters.</p>
            <Link className="font-bold text-accent" href="/">Clear filters</Link>
          </div>
        )}
      </main>
      <footer className="mt-7 border-t border-outline pt-4 pb-6 text-muted">
        <small>Bengaluru pilot · Includes sample listings</small>
      </footer>
    </div>
  );
}
