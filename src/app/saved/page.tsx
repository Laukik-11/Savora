import Link from "next/link";
import { getLibrary, type SavedPlace } from "@/lib/library";
import { LibraryForm } from "@/components/library-form";
import { PlaylistMap } from "@/components/place-map";
import { LibraryOperation, PersonalPlace } from "@/components/personal-place";
import { GeoapifyCredit } from "@/components/geoapify-credit";
import { addPlaylistPlace, createPlaylist, manageLibrary, savePlace } from "./actions";
import { EmptyState, PageIntro } from "@/components/page-intro";
import { CollectionCover } from "@/components/collection-cover";
import { Bookmark, Plus } from "lucide-react";

const field = "field mt-1";
const views = [
  ["saved", "Saved"], ["liked", "Liked"], ["disliked", "Disliked"], ["visited", "Visited"], ["want", "Want to visit"],
] as const;

function placeName(place: SavedPlace) {
  return place.restaurant?.name ?? place.name ?? "Saved link";
}

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ filter?: string; collection?: string }> }) {
  const { filter, collection } = await searchParams;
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
    <main className="page-width interior grid gap-7 sm:gap-10">
      <PageIntro title="Your food library" description="Keep places you want to try and collect the ones you’d go back to." art="scrapbook"
        action={<Link href="/places/new" className="button button-primary mt-1 w-fit"><Plus size={18} aria-hidden="true" /> Add a place</Link>} />
      {!library ? <p role="alert">Saved places are temporarily unavailable.</p> : (
        <>
          <section className="grid gap-3" id="collections" aria-labelledby="collections-heading">
            <h2 id="collections-heading" className="section-title">Collections</h2>
            {!library.playlists.length && <p className="text-muted">Create a playlist for your next trip, date night or café crawl.</p>}
            <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {library.playlists.map((playlist, index) => (
              <details className="panel" key={playlist.id} id={`playlist-${playlist.id}`} open={collection === playlist.id || undefined}>
                <summary className="lift block rounded-card [&::-webkit-details-marker]:hidden"><CollectionCover playlist={playlist} index={index} /></summary>
                <div className="p-4">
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
                </div>
              </details>
            ))}
            </div>
            <details className="inline-disclosure max-w-lg" id="new-playlist">
              <summary className="min-h-9 content-center">New playlist</summary>
              <LibraryForm action={createPlaylist} label="Create playlist">
                <label>Playlist name<input className={field} name="name" maxLength={100} required /></label>
              </LibraryForm>
            </details>
          </section>
          <section className="grid gap-3">
            <h2 className="section-title">Your places</h2>
            <nav aria-label="Filter your places" className="flex flex-wrap gap-2">
              {views.map(([value, label]) => (
                <Link key={value} href={value === "saved" ? "/saved" : `/saved?filter=${value}`}
                  aria-current={value === selected[0] ? "page" : undefined}
                  className="button">
                  {label}
                </Link>
              ))}
            </nav>
            {!filtered.length && <EmptyState title={selected[0] === "saved" ? "Nothing bookmarked yet" : "No places in this view"} art="scrapbook">
              {selected[0] === "saved" ? <><p>Bookmark a restaurant or save a link to start your library.</p><Link href="/explore" className="button button-primary">Explore places</Link></> : <p>Try another filter to see more of your library.</p>}
            </EmptyState>}
            <ul className="grid gap-4 sm:grid-cols-2">
              {filtered.map((place) => (
                <li className="panel grid min-w-0 content-start gap-1.5 p-4 sm:p-5" key={place.id}>
                  <h3 className="text-xl font-bold tracking-tight wrap-anywhere">{place.restaurantId
                    ? <Link href={`/places/${place.restaurantId}`} className="text-accent">{placeName(place)}</Link>
                    : placeName(place)}</h3>
                  {place.restaurant && <p className="text-sm text-muted">{place.restaurant.locality}</p>}
                  <PersonalPlace place={place} compact playlists={library.playlists} />
                </li>
              ))}
            </ul>
          </section>
          {selected[0] === "saved" && inactive.length > 0 && <details className="inline-disclosure">
            <summary className="cursor-pointer font-bold">Unsaved places · {inactive.length}</summary>
            <ul className="grid gap-3 pt-3">
              {inactive.map(place => <li className="border-t border-outline pt-2" key={place.id}>
                <h3 className="font-bold">{placeName(place)}</h3>
                <PersonalPlace place={place} compact playlists={library.playlists} />
              </li>)}
            </ul>
          </details>}
          <section className="panel grid max-w-lg gap-3 p-5" id="save-link">
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight"><Bookmark size={19} aria-hidden="true" /> Save a link</h2>
            <LibraryForm action={savePlace} label="Save link">
              <label>Maps pin or Reel link<input className={field} name="sourceUrl" type="url" maxLength={2048} required /></label>
              <label>Place name (optional)<input className={field} name="name" maxLength={120} /></label>
              <label>Note (optional)<input className={field} name="note" maxLength={500} /></label>
            </LibraryForm>
          </section>
          {library.places.some(place => place.restaurant?.sources?.length) && <GeoapifyCredit />}
        </>
      )}
    </main>
  );
}
