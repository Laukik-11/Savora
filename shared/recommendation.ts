import type { Restaurant } from "./restaurant";
import type { ExternalPlace } from "./external-place";

export type RecommendationQuery = {
  cuisine?: string;
  avoidCuisine?: string;
  craving?: string;
  occasion?: string;
  budget?: number;
  city?: string;
  locality?: string;
  nearby?: { latitude: number; longitude: number };
  maxDistanceKm?: number;
  mode?: "explore" | "revisit" | "favourites" | "mix";
  includeExternal?: boolean;
  exclude?: string[];
};

export type Recommendation = {
  key: string;
  restaurant: Restaurant;
  external?: ExternalPlace;
  reasons: string[];
  distanceKm?: number;
  breakdown: Record<string, number>;
};

export type RecommendationResult = {
  recommendations: Recommendation[];
  warnings: string[];
};
