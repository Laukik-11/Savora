import Link from "next/link";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import { redirect } from "next/navigation";
import { Discover } from "@/components/discover";
import { DiscoverControls } from "@/components/discover-controls";
import { EmptyState } from "@/components/page-intro";
import { RestaurantCard } from "@/components/restaurant-card";
import { SearchBox } from "@/components/search-box";
import { getLibrary } from "@/lib/library";
import { getOptions, getRestaurantPage } from "@/lib/restaurants";
import { catalogQuery, interpretSearch, type SearchParams } from "@/lib/search-intent";

export async function CatalogPage({ searchParams, path }: { searchParams: Promise<SearchParams>; path: "/search" | "/explore" }) {
  const values = await searchParams;
  const query = catalogQuery(values);
  const isSearch = path === "/search";
  const optionsPromise = getOptions();
  const libraryPromise = getLibrary();
  const interpretation = isSearch ? interpretSearch(query, (await optionsPromise).locations) : { applied: query, redirect: undefined };
  if (interpretation.redirect) redirect(interpretation.redirect);
  const applied = interpretation.applied;
  const target = new URLSearchParams();
  for (const name of ["city", "locality", "cuisine"] as const) {
    const value = applied.get(name);
    if (value) target.set(name, value);
  }
  const recommendationLink = (value: Record<string, string>) => `/recommend?${new URLSearchParams({ ...Object.fromEntries(target), ...value })}`;
  const apiQuery = new URLSearchParams(applied);
  apiQuery.set("limit", "18");
  apiQuery.set("includeSavedNotes", "true");
  const [result, library, options] = await Promise.all([getRestaurantPage(apiQuery), libraryPromise, optionsPromise]);
  const referenceCuisine = applied.get("cuisine") ?? result?.data.find(restaurant => restaurant.cuisines.length > 0)?.cuisines[0];
  const savedByRestaurant = new Map(library?.places.map(place => [place.restaurantId, place]));
  const searchTerms = (applied.get("search") ?? "").toLowerCase().split(/\s+/u).filter(Boolean);
  const pageUrl = (page: number) => {
    const params = new URLSearchParams(query);
    params.set("page", String(page));
    return `${path}?${params}`;
  };

  return <main className="page-width interior grid gap-5 sm:gap-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-2">
        <h1 className="text-display">{isSearch ? "Search results" : "Explore places"}</h1>
        {!isSearch && <p className="text-muted">Find a new spot by cuisine, city or neighbourhood.</p>}
      </div>
      {isSearch && <Link href="/explore" className="button"><Compass size={17} aria-hidden="true" /> Explore</Link>}
    </div>
    <div className="grid max-w-3xl gap-2.5">
      <div className="grid"><SearchBox value={query.get("search") ?? ""} action={path}
        city={query.get("city") ?? undefined} locality={query.get("locality") ?? undefined} cuisine={query.get("cuisine") ?? undefined}
        sort={query.get("sort") ?? undefined} order={query.get("order") ?? undefined} /></div>
      <DiscoverControls key={applied.toString()} query={applied.toString()} path={path} locations={options.locations} cuisines={options.cuisines} showFilters={values.filters === "1"} />
      {isSearch && query.get("search") !== applied.get("search") && <p role="status" className="text-sm text-muted">Searching for <strong>{applied.get("search") || "places"}</strong> in the selected area.</p>}
    </div>
    {result ? (
      <section aria-labelledby="restaurants-title" className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight" id="restaurants-title">{isSearch ? "Matching places" : "The catalogue"}</h2>
          <span className="text-sm text-muted" role="status">{result.pagination.total} {result.pagination.total === 1 ? "place" : "places"}</span>
        </div>
        <Discover count={result.data.length} places={result.data.flatMap(restaurant => restaurant.coordinates ? [{
          ...restaurant.coordinates, name: restaurant.name, locality: restaurant.location.locality,
          saved: savedByRestaurant.get(restaurant.id)?.isSaved === true,
        }] : [])}>
          {result.data.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.map(restaurant => {
                const place = savedByRestaurant.get(restaurant.id);
                const notes = place?.isSaved && library ? [place.note, ...library.playlists.flatMap(playlist => playlist.entries
                  .filter(entry => entry.savedPlaceId === place.id).map(entry => entry.note))] : [];
                const matchingNote = notes.find(note => note && searchTerms.some(term => note.toLowerCase().includes(term)));
                return <RestaurantCard key={restaurant.id} restaurant={restaurant} signals={place} placeId={place?.id} savedNote={place?.isSaved ? place.note : undefined}
                  matchingNote={matchingNote ?? undefined} />;
              })}
            </div>
          ) : <EmptyState title={result.pagination.total ? "No places on this page" : "No matching places"}>
            <p>{result.pagination.total ? "Try an earlier page." : "Try a restaurant, dish or neighbourhood name, or remove a filter. Search covers the catalogue and your saved notes."}</p>
            <Link href="/explore" className="button">Browse all places</Link>
          </EmptyState>}
        </Discover>
        {isSearch && <nav aria-label="Refine with recommendations" className="flex flex-wrap gap-2 pt-2">
          <Link href={recommendationLink({ mode: "explore" })} className="chip-link">Somewhere new</Link>
          <Link href={recommendationLink({ mode: "favourites" })} className="chip-link">My favourites</Link>
          <Link href="/recommend?nearby=1" className="chip-link">Something nearby</Link>
          {referenceCuisine && <Link href={recommendationLink({ cuisine: "", avoidCuisine: referenceCuisine })} className="chip-link">Different cuisine</Link>}
        </nav>}
        {result.pagination.totalPages > 1 || result.pagination.page > 1 ? (
          <nav aria-label="Restaurant result pages" className="mt-5 flex flex-wrap items-center gap-3">
            {result.pagination.hasPreviousPage && (
              <Link className="button" href={pageUrl(Math.min(result.pagination.page - 1, result.pagination.totalPages))} prefetch={false}>
                <ArrowLeft size={17} aria-hidden="true" /> Previous
              </Link>
            )}
            <span className="text-sm text-muted">Page {result.pagination.page} of {result.pagination.totalPages}</span>
            {result.pagination.hasNextPage && (
              <Link className="button" href={pageUrl(result.pagination.page + 1)} prefetch={false}>Next <ArrowRight size={17} aria-hidden="true" /></Link>
            )}
            {result.pagination.page > result.pagination.totalPages && <Link className="button" href={pageUrl(1)} prefetch={false}>First page</Link>}
          </nav>
        ) : null}
      </section>
    ) : <div role="alert"><EmptyState title="Couldn’t load restaurants">
      <p>Refresh the page or try clearing your filters.</p><Link className="button" href={path}>Clear filters</Link>
    </EmptyState></div>}
  </main>;
}
