import "server-only";

export type SavedPlace = {
  id: string;
  restaurantId: string | null;
  name: string | null;
  sourceUrl: string | null;
  note: string | null;
  restaurant: { name: string; locality: string; latitude: number | null; longitude: number | null } | null;
};

export type Playlist = {
  id: string;
  name: string;
  entries: { savedPlaceId: string; note: string | null }[];
};

type Library = { places: SavedPlace[]; playlists: Playlist[] };

export function libraryRequest(path = "", init?: RequestInit) {
  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
  return fetch(new URL(`/library${path}`, base), {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}

export async function getLibrary(): Promise<Library | null> {
  try {
    const response = await libraryRequest();
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data?.places) && Array.isArray(data?.playlists) ? data : null;
  } catch {
    return null;
  }
}
