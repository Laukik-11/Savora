import Link from "next/link";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { getRestaurantPage } from "@/lib/restaurants";
import { LibraryForm } from "@/components/library-form";
import { LibraryOperation } from "@/components/personal-place";
import { manageLibrary } from "@/app/saved/actions";
import { ExternalPlaces } from "@/components/external-places";
import { getLibrary } from "@/lib/library";
import { PageIntro } from "@/components/page-intro";
import { Search } from "lucide-react";

export default async function AddPlace({ searchParams }: { searchParams: Promise<{ name?: string; savedPlaceId?: string }> }) {
  const { name, savedPlaceId } = await searchParams;
  const search = typeof name === "string" ? name.trim().slice(0, 120) : "";
  const [results, library] = await Promise.all([
    search ? getRestaurantPage(new URLSearchParams({ search, limit: "10" })) : undefined,
    getLibrary(),
  ]);

  return (
    <main className="form-width interior grid gap-5">
      <PageIntro title="Add a place" description="Check for an existing listing, import the right outlet or add it by hand." art="phone" color="bg-apricot" />
      <form action="/places/new" className="panel flex flex-wrap items-end gap-2.5 p-4 sm:p-5">
        {savedPlaceId && <input type="hidden" name="savedPlaceId" value={savedPlaceId} />}
        <label className="grid min-w-0 flex-1 basis-44 gap-1.5 text-sm font-semibold">Search existing restaurants
          <input type="search" name="name" className="field" defaultValue={search} placeholder="Restaurant or café name" maxLength={120} required />
        </label>
        <button className="button button-primary"><Search size={17} aria-hidden="true" /> Search</button>
      </form>
      {search && !results && <p role="alert">Couldn’t check the catalog. Search again to continue.</p>}
      {results && (
        <section className="grid gap-3">
          {results.data.length ? <ul className="grid gap-2">{results.data.map(place => (
            <li key={place.id} className="panel grid gap-1 p-3">
              <Link href={`/places/${encodeURIComponent(place.id)}`} className="font-bold text-accent">{place.name}</Link>
              <p>{place.location.address} · {place.location.locality}, {place.location.city}</p>
              {savedPlaceId && <LibraryForm action={manageLibrary} label="Link this outlet to my save">
                <LibraryOperation id={savedPlaceId} operation="link-place" />
                <input type="hidden" name="restaurantId" value={place.id} />
              </LibraryForm>}
            </li>
          ))}</ul> : <p>No catalog matches for “{search}”.</p>}
          <details className="inline-disclosure p-5" open={!results.data.length}>
            <summary className="mb-3 cursor-pointer font-bold">Add a different outlet</summary>
            <RestaurantEditor suggestedName={search} />
          </details>
        </section>
      )}
      <details className="inline-disclosure p-5">
        <summary className="min-h-9 content-center">Search outside Savora</summary>
        <ExternalPlaces defaultName={search} playlists={library?.playlists.map(({ id, name }) => ({ id, name }))} />
      </details>
      <p className="text-sm text-muted">Only have a link? <Link href="/saved#save-link" className="text-link">Save it for later.</Link></p>
    </main>
  );
}
