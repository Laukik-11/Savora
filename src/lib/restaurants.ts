import "server-only";
import type { Restaurant } from "@/types/restaurant";

type RestaurantsResult =
  | { ok: true; restaurants: Restaurant[] }
  | { ok: false; message: string };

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

export async function getRestaurants(): Promise<RestaurantsResult> {
  const baseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";

  try {
    const response = await fetch(new URL("/restaurants", baseUrl), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    // fetch rejects for network failures, but not for HTTP 4xx/5xx statuses.
    if (!response.ok) {
      console.error("Restaurant API returned HTTP", response.status);
      return { ok: false, message: "We couldn’t load restaurants. Please try again later." };
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data) || !data.every(isRestaurant)) {
      console.error("Restaurant API returned an invalid response shape");
      return { ok: false, message: "We couldn’t load restaurants. Please try again later." };
    }

    return { ok: true, restaurants: data };
  } catch (error) {
    // Technical details stay in the server terminal, not the rendered UI.
    console.error("Restaurant API request failed:", error instanceof Error ? error.message : "Unknown error");
    return {
      ok: false,
      message: "The restaurant service is temporarily unavailable. Please try again later.",
    };
  }
}
