import Link from "next/link";
import { getLibrary, type SavedPlace } from "@/lib/library";
import { LibraryForm } from "@/components/library-form";
import { PlaylistMap } from "@/components/place-map";
import { addPlaylistPlace, createPlaylist, savePlace } from "./actions";

const field = "w-full border border-outline bg-surface px-3 py-2";

function placeName(place: SavedPlace) {
  return place.restaurant?.name ?? place.name ?? "Saved link";
}

export default async function SavedPage() {
  const library = await getLibrary();
  const places = new Map(library?.places.map((place) => [place.id, place]));

  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-260 gap-7 py-6">
      <Link href="/" className="w-fit font-bold text-accent">← Discover</Link>
      <h1 className="text-display">Saved</h1>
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
                <ul className="my-3 grid gap-2">
                  {playlist.entries.map((entry) => {
                    const place = places.get(entry.savedPlaceId);
                    if (!place) return null;
                    return <li key={entry.savedPlaceId}><strong>{placeName(place)}</strong>{entry.note && <p>{entry.note}</p>}</li>;
                  })}
                </ul>
                {playlist.entries.length > 0 && <PlaylistMap places={playlist.entries.flatMap(entry => {
                  const restaurant = places.get(entry.savedPlaceId)?.restaurant;
                  return restaurant && restaurant.latitude !== null && restaurant.longitude !== null
                    ? [{ ...restaurant, latitude: restaurant.latitude, longitude: restaurant.longitude, saved: true }]
                    : [];
                })} />}
                {library.places.length > 0 && <LibraryForm action={addPlaylistPlace} label="Save to playlist">
                  <input type="hidden" name="playlistId" value={playlist.id} />
                  <label>Place<select className={field} name="savedPlaceId" required>
                    <option value="">Choose a saved place</option>
                    {library.places.map((place) => <option key={place.id} value={place.id}>
                      {placeName(place)}{place.restaurant && ` · ${place.restaurant.locality}`}
                    </option>)}
                  </select></label>
                  <label>Playlist note (optional)<input className={field} name="note" maxLength={500} /></label>
                </LibraryForm>}
              </details>
            ))}
          </section>
          <section className="grid gap-3">
            <h2 className="text-2xl font-bold">All places</h2>
            {!library.places.length && <p className="text-muted">Save a place from Discover or paste a link above.</p>}
            <ul className="grid gap-4 sm:grid-cols-2">
              {library.places.map((place) => (
                <li className="grid gap-1 border border-outline bg-surface p-4" key={place.id}>
                  <h3 className="text-lg font-bold">{placeName(place)}</h3>
                  {place.restaurant && <p className="text-sm text-muted">{place.restaurant.locality}</p>}
                  {place.note && <p className="wrap-break-word">{place.note}</p>}
                  {place.sourceUrl && <a href={place.sourceUrl} className="w-fit font-bold text-accent underline">Open original link</a>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
