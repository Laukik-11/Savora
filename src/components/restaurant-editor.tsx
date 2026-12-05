import type { ExternalPlace } from "@shared/external-place";
import type { Restaurant } from "@shared/restaurant";
import { LibraryForm } from "@/components/library-form";
import { writeRestaurant } from "@/app/places/actions";

const field = "w-full border border-outline bg-surface px-3 py-2";

export function RestaurantEditor({ restaurant, suggestedName, external, playlists = [], planId }: {
  restaurant?: Restaurant;
  suggestedName?: string;
  external?: ExternalPlace;
  playlists?: { id: string; name: string }[];
  planId?: string;
}) {
  return (
    <LibraryForm action={writeRestaurant} label={restaurant ? "Save restaurant details" : planId ? "Import and save dining plan" : external ? "Import place" : "Add to Discover"}>
      {external && <input type="hidden" name="providerPlaceId" value={external.providerPlaceId} />}
      {planId && <input type="hidden" name="planId" value={planId} />}
      {restaurant && <input type="hidden" name="id" value={restaurant.id} />}
      <label>Restaurant name<input className={field} name="name" maxLength={120} defaultValue={restaurant?.name ?? external?.name ?? suggestedName} required /></label>
      <label>Type<input className={field} name="type" maxLength={80} defaultValue={restaurant?.type ?? external?.type} placeholder="Café, bakery, or restaurant" required /></label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label>City<input className={field} name="city" maxLength={100} defaultValue={restaurant?.location.city ?? external?.city ?? "Bengaluru"} required /></label>
        <label>Neighbourhood<input className={field} name="locality" maxLength={100} defaultValue={restaurant?.location.locality ?? external?.locality} required={!external && !restaurant?.externalProvider} /></label>
      </div>
      <label>Outlet address<input className={field} name="address" maxLength={240} defaultValue={restaurant?.location.address ?? external?.address} required={!external && !restaurant?.externalProvider} /></label>
      <label>Cuisines (comma-separated)<input className={field} name="cuisines" maxLength={1200} defaultValue={(restaurant?.cuisines ?? external?.cuisines)?.join(", ")} /></label>
      <label>Description<textarea className={field} name="description" maxLength={1000} defaultValue={restaurant?.description ?? external?.description} /></label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label>Latitude (optional)<input className={field} name="latitude" type="number" min={-90} max={90} step="any" defaultValue={restaurant?.coordinates?.latitude ?? external?.latitude ?? undefined} /></label>
        <label>Longitude (optional)<input className={field} name="longitude" type="number" min={-180} max={180} step="any" defaultValue={restaurant?.coordinates?.longitude ?? external?.longitude ?? undefined} /></label>
      </div>
      <label>Website (optional)<input className={field} name="website" type="url" maxLength={2048} defaultValue={restaurant?.website ?? external?.website ?? ""} /></label>
      {external && <>
        <label><input type="checkbox" name="save" defaultChecked={!planId} /> Save to my library</label>
        {playlists.length > 0 && <label>Save to playlist (optional)
          <select name="playlistId" className={field}>
            <option value="">No playlist</option>
            {playlists.map(playlist => <option key={playlist.id} value={playlist.id}>{playlist.name}</option>)}
          </select>
        </label>}
      </>}
      <p className="text-sm text-muted">Enter both coordinates to show this outlet on the map.</p>
    </LibraryForm>
  );
}
