import "server-only";
import type { Restaurant, RestaurantPage } from "@shared/restaurant";

// HTTP JSON is external input. A TypeScript type alone cannot validate it.
function isRestaurant(value: unknown): value is Restaurant {
  if (typeof value !== "object" || value === null) return false;
  const restaurant = value as Record<string, unknown>;
  const location = restaurant.location;
  const coordinates = restaurant.coordinates;

  return (
    typeof restaurant.id === "string" &&
    typeof restaurant.name === "string" &&
    typeof restaurant.type === "string" &&
    typeof restaurant.description === "string" &&
    (restaurant.listingUrl === undefined || typeof restaurant.listingUrl === "string") &&
    (coordinates === undefined || (
      typeof coordinates === "object" && coordinates !== null &&
      "latitude" in coordinates && typeof coordinates.latitude === "number" &&
      "longitude" in coordinates && typeof coordinates.longitude === "number" &&
      Math.abs(coordinates.latitude) <= 90 && Math.abs(coordinates.longitude) <= 180
    )) &&
    Array.isArray(restaurant.cuisines) &&
    restaurant.cuisines.every((cuisine: unknown) => typeof cuisine === "string") &&
    typeof location === "object" &&
    location !== null &&
    "locality" in location && typeof location.locality === "string" &&
    "city" in location && typeof location.city === "string" &&
    "address" in location && typeof location.address === "string"
  );
}

async function catalogResponse(path: string) {
  try {
    const baseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    return await fetch(new URL(path, baseUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return null;
  }
}

export async function getRestaurantPage(params: URLSearchParams): Promise<RestaurantPage | null> {
  const response = await catalogResponse(`/restaurants?${params}`);
  if (!response?.ok) return null;

  try {
    const result = await response.json();
    if (!Array.isArray(result?.data) || !result.data.every(isRestaurant) ||
        !result.pagination || !["page", "limit", "total", "totalPages"].every(
          key => Number.isSafeInteger(result.pagination[key]) && result.pagination[key] >= 0,
        ) || result.pagination.page < 1 || result.pagination.limit < 1 ||
        typeof result.pagination.hasNextPage !== "boolean" || typeof result.pagination.hasPreviousPage !== "boolean") return null;
    return result;
  } catch {
    return null;
  }
}

export async function getRestaurant(id: string): Promise<Restaurant | "missing" | null> {
  const response = await catalogResponse(`/restaurants/${encodeURIComponent(id)}`);
  if (response?.status === 404 || response?.status === 400) return "missing";
  if (!response?.ok) return null;
  const result: unknown = await response.json().catch(() => null);
  return isRestaurant(result) ? result : null;
}

export async function getOptions() {
  const [places, cuisines] = await Promise.all([
    catalogResponse("/restaurants/localities"),
    catalogResponse("/cuisines"),
  ]);
  const locations: unknown = places?.ok ? await places.json().catch(() => null) : null;
  const cuisineList: unknown = cuisines?.ok ? await cuisines.json().catch(() => null) : null;

  return {
    locations: Array.isArray(locations) ? locations.filter(
      (row): row is { city: string; locality: string } => typeof row?.city === "string" && typeof row?.locality === "string",
    ) : [],
    cuisines: Array.isArray(cuisineList) ? cuisineList.flatMap(
      row => typeof row?.name === "string" ? [row.name] : [],
    ) : [],
  };
}
