import Link from "next/link";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { getRestaurantPage } from "@/lib/restaurants";
import { LibraryForm } from "@/components/library-form";
import { LibraryOperation } from "@/components/personal-place";
import { manageLibrary } from "@/app/saved/actions";
import { ExternalPlaces } from "@/components/external-places";
import { getLibrary } from "@/lib/library";

export default async function AddPlace({ searchParams }: { searchParams: Promise<{ name?: string; savedPlaceId?: string }> }) {
  const { name, savedPlaceId } = await searchParams;
  const search = typeof name === "string" ? name.trim().slice(0, 120) : "";
  const [results, library] = await Promise.all([
    search ? getRestaurantPage(new URLSearchParams({ search, limit: "10" })) : undefined,
    getLibrary(),
  ]);

  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-180 gap-5 py-6">
      <Link href="/" className="font-bold text-accent">← Discover</Link>
      <h1 className="text-display">Add a place</h1>
      <form action="/places/new" className="flex flex-wrap items-end gap-2">
        {savedPlaceId && <input type="hidden" name="savedPlaceId" value={savedPlaceId} />}
        <label className="grid flex-1 basis-48 gap-1">Search existing restaurants
          <input type="search" name="name" className="border border-outline bg-surface p-2" defaultValue={search} maxLength={120} required />
        </label>
        <button className="border border-ink bg-accent px-3 py-2 font-bold text-surface">Search</button>
      </form>
      {search && !results && <p role="alert">Couldn’t check the catalog. Search again to continue.</p>}
      {results && (
        <section className="grid gap-3">
          {results.data.length ? <ul className="grid gap-2">{results.data.map(place => (
            <li key={place.id} className="border border-outline bg-surface p-3">
              <Link href={`/places/${encodeURIComponent(place.id)}`} className="font-bold text-accent">{place.name}</Link>
              <p>{place.location.address} · {place.location.locality}, {place.location.city}</p>
              {savedPlaceId && <LibraryForm action={manageLibrary} label="Link this outlet to my save">
                <LibraryOperation id={savedPlaceId} operation="link-place" />
                <input type="hidden" name="restaurantId" value={place.id} />
              </LibraryForm>}
            </li>
          ))}</ul> : <p>No catalog matches for “{search}”.</p>}
          <details className="border border-outline bg-surface p-4" open={!results.data.length}>
            <summary className="mb-3 cursor-pointer font-bold">Add a different outlet</summary>
            <RestaurantEditor suggestedName={search} />
          </details>
        </section>
      )}
      <details className="border border-outline bg-surface p-4">
        <summary className="mb-3 cursor-pointer font-bold">Search outside Savora</summary>
        <ExternalPlaces defaultName={search} playlists={library?.playlists.map(({ id, name }) => ({ id, name }))} />
      </details>
    </main>
  );
}
