import type { PersonalSignals } from "./visit";

export type DiscoverySource = { id: string; url: string; note: string | null };

export type SavedPlace = PersonalSignals & {
  id: string;
  restaurantId: string | null;
  name: string | null;
  sourceUrl: string | null;
  note: string | null;
  isSaved: boolean;
  rating: number | null;
  dishes: string[];
  sources: DiscoverySource[];
  restaurant: {
    name: string;
    locality: string;
    latitude: number | null;
    longitude: number | null;
    sources?: { provider: string }[];
  } | null;
};

export type Playlist = {
  id: string;
  name: string;
  entries: { savedPlaceId: string; note: string | null }[];
};
