import type { RestaurantInput } from "./restaurant";

export type ExternalSearch = {
  name?: string;
  city?: string;
  radiusKm?: number;
  cuisine?: string;
  category?: "cafe" | "bakery" | "ice_cream";
  locality?: string;
  nearby?: { latitude: number; longitude: number };
};

export type ExternalPlace = RestaurantInput & {
  provider: "geoapify";
  providerPlaceId: string;
  distanceMeters?: number;
  existingRestaurantId?: string;
};
