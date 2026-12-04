import type { RestaurantInput } from "./restaurant";

export type ExternalSearch = {
  name?: string;
  city: string;
  locality?: string;
  nearby?: { latitude: number; longitude: number };
};

export type ExternalPlace = RestaurantInput & {
  provider: "geoapify";
  providerPlaceId: string;
  distanceMeters?: number;
  existingRestaurantId?: string;
};
