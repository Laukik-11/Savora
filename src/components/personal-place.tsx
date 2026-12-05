import Link from "next/link";
import { VisitSignals } from "@/components/visit-signals";
import type { Playlist, SavedPlace } from "@shared/library";
import { addPlaylistPlace, manageLibrary } from "@/app/saved/actions";
import { LibraryForm } from "@/components/library-form";
import { experienceLabels } from "@/lib/visit-labels";

const field = "field mt-1";

export function LibraryOperation({ id, operation, childId }: { id: string; operation: string; childId?: string }) {
  return <>
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="operation" value={operation} />
    {childId && <input type="hidden" name="childId" value={childId} />}
  </>;
}

export function PersonalPlace({ place, showSignals = true, compact = false, playlists = [] }: {
  place: SavedPlace; showSignals?: boolean; compact?: boolean; playlists?: Playlist[];
}) {
  const membership = playlists.filter(list => list.entries.some(entry => entry.savedPlaceId === place.id));
  const available = playlists.filter(list => !membership.includes(list));
  const latestExperience = place.visits.find(visit => visit.experience)?.experience;
  const management = <div className="grid gap-4">
      {showSignals && place.restaurantId && <VisitSignals restaurantId={place.restaurantId} signals={place} history />}
      <details>
        <summary className="cursor-pointer font-bold text-accent">Edit personal details</summary>
        <LibraryForm action={manageLibrary} label="Save personal details">
          <LibraryOperation id={place.id} operation="edit-place" />
          {!place.restaurantId && <label>Name<input className={field} name="name" maxLength={120} defaultValue={place.name ?? ""} /></label>}
          {!place.restaurantId && <label>Visit status<select className={field} name="visitStatus" defaultValue={place.visitStatus ?? "WANT_TO_VISIT"}>
            <option value="WANT_TO_VISIT">Want to visit</option><option value="VISITED">Visited</option>
          </select></label>}
          <label>Personal rating<select className={field} name="rating" defaultValue={place.rating ?? ""}>
            <option value="">No rating</option>{[1, 2, 3, 4, 5].map(rating => <option key={rating} value={rating}>{rating} / 5</option>)}
          </select></label>
          <label>Favourite dishes (comma-separated)<input className={field} name="dishes" defaultValue={place.dishes.join(", ")} /></label>
          <label>Note<textarea className={field} name="note" maxLength={500} defaultValue={place.note ?? ""} /></label>
        </LibraryForm>
      </details>
      <section className="grid gap-2">
        <h3 className="font-bold">Discovery sources</h3>
        {place.sources.map(source => (
          <div key={source.id} className="grid gap-1 border-l-2 border-outline pl-3">
            <a className="wrap-anywhere font-bold text-accent underline" href={source.url}>{new URL(source.url).hostname}</a>
            {source.note && <p className="wrap-break-word">{source.note}</p>}
            <details>
              <summary className="cursor-pointer text-sm">Edit or remove source</summary>
              <LibraryForm action={manageLibrary} label="Save source">
                <LibraryOperation id={place.id} childId={source.id} operation="edit-source" />
                <label>Original link<input className={field} name="url" type="url" maxLength={2048} required defaultValue={source.url} /></label>
                <label>Context (optional)<input className={field} name="note" maxLength={500} defaultValue={source.note ?? ""} /></label>
              </LibraryForm>
              <LibraryForm action={manageLibrary} label="Remove source" confirmation="Remove this link from the save?">
                <LibraryOperation id={place.id} childId={source.id} operation="remove-source" />
              </LibraryForm>
            </details>
          </div>
        ))}
        <details>
          <summary className="cursor-pointer font-bold text-accent">Add a source</summary>
          <LibraryForm action={manageLibrary} label="Add source">
            <LibraryOperation id={place.id} operation="add-source" />
            <label>Original link<input className={field} name="url" type="url" placeholder="Instagram, YouTube, Maps, or a website" maxLength={2048} required /></label>
            <label>Context (optional)<input className={field} name="note" maxLength={500} /></label>
          </LibraryForm>
        </details>
      </section>
      {!compact && place.isSaved && available.length > 0 && <details>
        <summary className="min-h-11 content-center font-bold text-accent">Add to a collection</summary>
        <LibraryForm action={addPlaylistPlace} label="Save to playlist">
          <input type="hidden" name="savedPlaceId" value={place.id} />
          <label>Playlist<select className={field} name="playlistId" required defaultValue="">
            <option value="">Choose a playlist</option>
            {available.map(list => <option key={list.id} value={list.id}>{list.name}</option>)}
          </select></label>
          <label>Playlist note (optional)<input className={field} name="note" maxLength={500} /></label>
        </LibraryForm>
      </details>}
      {!place.restaurantId && <Link href={`/places/new?${new URLSearchParams({ savedPlaceId: place.id, name: place.name ?? "" })}`} className="font-bold text-accent">Link to a restaurant</Link>}
      <LibraryForm action={manageLibrary} label={place.isSaved ? "Unsave place" : "Restore to Saved"}>
        <LibraryOperation id={place.id} operation={place.isSaved ? "archive-place" : "restore-place"} />
      </LibraryForm>
  </div>;

  return <div className="grid gap-2.5">
    <div className="flex flex-wrap gap-1.5">
      <span className="chip">{place.visitStatus === "VISITED" ? "Visited" : place.visitStatus === "WANT_TO_VISIT" ? "Want to visit" : "No visit recorded"}</span>
      {place.rating != null && <span className="chip bg-lavender">{place.rating}/5</span>}
      {latestExperience && <span className="chip bg-soft">{experienceLabels[latestExperience]}</span>}
      {!place.isSaved && <span className="chip">Unsaved</span>}
    </div>
    {place.note && <p className={`wrap-break-word ${compact ? "line-clamp-2 text-sm" : ""}`}>{place.note}</p>}
    {!compact && place.dishes.length > 0 && <p className="text-sm">Favourite dishes: {place.dishes.join(", ")}</p>}
    {membership.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Collections">
      {membership.map(list => <Link key={list.id} className="chip-link wrap-anywhere" href={`/saved?collection=${encodeURIComponent(list.id)}#playlist-${list.id}`}>{list.name}</Link>)}
    </div>}
    {compact ? <details><summary className="min-h-11 content-center text-sm font-bold text-accent">Details and sources</summary>
      {place.note && <p className="mb-2 wrap-break-word text-sm">{place.note}</p>}{management}
    </details> : management}
  </div>;
}
