import Link from "next/link";
import { getLibrary, type SavedPlace } from "@/lib/library";
import { LibraryForm } from "@/components/library-form";
import { PlaylistMap } from "@/components/place-map";
import { LibraryOperation, PersonalPlace } from "@/components/personal-place";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import { addPlaylistPlace, createPlaylist, manageLibrary, savePlace } from "./actions";

const field = "w-full border border-outline bg-surface px-3 py-2";
const views = [
  ["saved", "Saved"], ["liked", "Liked"], ["disliked", "Disliked"], ["visited", "Visited"], ["want", "Want to visit"],
] as const;

function placeName(place: SavedPlace) {
  return place.restaurant?.name ?? place.name ?? "Saved link";
}

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { filter } = await searchParams;
  const selected = views.find(([value]) => value === filter) ?? views[0];
  const library = await getLibrary();
  const active = library?.places.filter(place => place.isSaved) ?? [];
  const inactive = library?.places.filter(place => !place.isSaved &&
    (place.visitStatus || place.reaction || place.sources.length || place.note || place.rating || place.dishes.length)) ?? [];
  const filtered = (library?.places ?? []).filter(place => {
    switch (selected[0]) {
      case "liked": return place.reaction === "LIKE";
      case "disliked": return place.reaction === "DISLIKE";
      case "visited": return place.visitStatus === "VISITED";
      case "want": return place.visitStatus === "WANT_TO_VISIT";
      default: return place.isSaved;
    }
  });
  const places = new Map(library?.places.map((place) => [place.id, place]));

  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-260 gap-7 py-6">
      <Link href="/" className="w-fit font-bold text-accent">← Discover</Link>
      <h1 className="text-display">Saved</h1>
      <Link href="/places/new" className="w-fit font-bold text-accent">Add a place</Link>
      {!library ? <p role="alert">Saved places are temporarily unavailable.</p> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="grid content-start gap-3 border border-outline bg-surface p-5">
              <h2 className="text-xl font-bold">Save a link</h2>
              <LibraryForm action={savePlace} label="Save link">
                <label>Maps pin or Reel link<input className={field} name="sourceUrl" type="url" maxLength={2048} required /></label>
                <label>Place name (optional)<input className={field} name="name" maxLength={120} /></label>
                <label>Note (optional)<input className={field} name="note" maxLength={500} /></label>
              </LibraryForm>
            </section>
            <section className="grid content-start gap-3 border border-outline bg-surface p-5">
              <h2 className="text-xl font-bold">New playlist</h2>
              <LibraryForm action={createPlaylist} label="Create playlist">
                <label>Playlist name<input className={field} name="name" maxLength={100} required /></label>
              </LibraryForm>
            </section>
          </div>
          <section className="grid gap-3">
            <h2 className="text-2xl font-bold">Playlists</h2>
            {!library.playlists.length && <p className="text-muted">Your playlists will appear here.</p>}
            {library.playlists.map((playlist) => (
              <details className="border border-outline bg-surface p-4" key={playlist.id}>
                <summary className="cursor-pointer font-bold">{playlist.name} · {playlist.entries.length}</summary>
                <details className="my-2">
                  <summary className="cursor-pointer text-sm">Rename or delete playlist</summary>
                  <LibraryForm action={manageLibrary} label="Rename playlist">
                    <LibraryOperation id={playlist.id} operation="rename-playlist" />
                    <label>Name<input className={field} name="name" maxLength={100} required defaultValue={playlist.name} /></label>
                  </LibraryForm>
                  <LibraryForm action={manageLibrary} label="Delete playlist" confirmation="Delete this playlist? The places will stay in your library.">
                    <LibraryOperation id={playlist.id} operation="delete-playlist" />
                  </LibraryForm>
                </details>
                <ul className="my-3 grid gap-2">
                  {playlist.entries.map((entry) => {
                    const place = places.get(entry.savedPlaceId);
                    if (!place) return null;
                    return <li className="grid gap-1 border-b border-outline py-2" key={entry.savedPlaceId}>
                      {place.restaurantId ? <Link href={`/places/${place.restaurantId}`} className="font-bold text-accent">{placeName(place)}</Link>
                        : <strong>{placeName(place)}</strong>}
                      {entry.note && <p>{entry.note}</p>}
                      <details>
                        <summary className="cursor-pointer text-sm">Edit playlist entry</summary>
                        <LibraryForm action={addPlaylistPlace} label="Save playlist note">
                          <input type="hidden" name="playlistId" value={playlist.id} />
                          <input type="hidden" name="savedPlaceId" value={place.id} />
                          <label>Playlist note<input className={field} name="note" maxLength={500} defaultValue={entry.note ?? ""} /></label>
                        </LibraryForm>
                        <LibraryForm action={manageLibrary} label="Remove from playlist">
                          <LibraryOperation id={playlist.id} childId={place.id} operation="remove-membership" />
                        </LibraryForm>
                      </details>
                    </li>;
                  })}
                </ul>
                {playlist.entries.length > 0 && <PlaylistMap places={playlist.entries.flatMap(entry => {
                  const restaurant = places.get(entry.savedPlaceId)?.restaurant;
                  return restaurant && restaurant.latitude !== null && restaurant.longitude !== null
                    ? [{ ...restaurant, latitude: restaurant.latitude, longitude: restaurant.longitude, saved: true }]
                    : [];
                })} />}
                {active.length > 0 && <LibraryForm action={addPlaylistPlace} label="Save to playlist">
                  <input type="hidden" name="playlistId" value={playlist.id} />
                  <label>Place<select className={field} name="savedPlaceId" required>
                    <option value="">Choose a saved place</option>
                    {active.filter(place => !playlist.entries.some(entry => entry.savedPlaceId === place.id)).map((place) => <option key={place.id} value={place.id}>
                      {placeName(place)}{place.restaurant && ` · ${place.restaurant.locality}`}
                    </option>)}
                  </select></label>
                  <label>Playlist note (optional)<input className={field} name="note" maxLength={500} /></label>
                </LibraryForm>}
              </details>
            ))}
          </section>
          <section className="grid gap-3">
            <h2 className="text-2xl font-bold">Your places</h2>
            <nav aria-label="Filter your places" className="flex flex-wrap gap-2">
              {views.map(([value, label]) => (
                <Link key={value} href={value === "saved" ? "/saved" : `/saved?filter=${value}`}
                  aria-current={value === selected[0] ? "page" : undefined}
                  className="border border-outline px-2.5 py-1 text-sm aria-[current=page]:border-accent aria-[current=page]:bg-soft">
                  {label}
                </Link>
              ))}
            </nav>
            {!filtered.length && <p className="text-muted">{selected[0] === "saved"
              ? "Save a place from Discover or paste a link above."
              : "No places match this filter yet."}</p>}
            <ul className="grid gap-4 sm:grid-cols-2">
              {filtered.map((place) => (
                <li className="grid gap-1 border border-outline bg-surface p-4" key={place.id}>
                  <h3 className="text-lg font-bold">{place.restaurantId
                    ? <Link href={`/places/${place.restaurantId}`} className="text-accent">{placeName(place)}</Link>
                    : placeName(place)}</h3>
                  {place.restaurant && <p className="text-sm text-muted">{place.restaurant.locality}</p>}
                  <PersonalPlace place={place} />
                </li>
              ))}
            </ul>
          </section>
          {selected[0] === "saved" && inactive.length > 0 && <details className="border border-outline bg-surface p-4">
            <summary className="cursor-pointer font-bold">Unsaved places · {inactive.length}</summary>
            <ul className="grid gap-3 pt-3">
              {inactive.map(place => <li className="border-t border-outline pt-2" key={place.id}>
                <h3 className="font-bold">{placeName(place)}</h3>
                <PersonalPlace place={place} />
              </li>)}
            </ul>
          </details>}
          {library.places.some(place => place.restaurant?.sources?.length) && <GeoapifyCredit />}
        </>
      )}
    </main>
  );
}
