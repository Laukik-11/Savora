import { z } from "zod";
import { ApiError } from "../../middleware/api-error";
import type { ExternalPlace, ExternalSearch } from "../../../shared/external-place";

export interface PlaceProvider {
  search(query: ExternalSearch): Promise<ExternalPlace[]>;
}

const text = z.string().trim().optional();
const point = z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) });
const region = point.extend({
  country_code: z.literal("in"),
  result_type: z.enum(["city", "suburb", "district", "county"]),
  bbox: z.object({ lon1: z.number(), lat1: z.number(), lon2: z.number(), lat2: z.number() }).optional(),
});
const place = point.extend({
  place_id: z.string().min(1).max(512), name: z.string().trim().min(1).max(120),
  city: text, suburb: text, district: text, neighbourhood: text, formatted: text,
  country_code: text, website: text, distance: z.number().nonnegative().optional(),
  categories: z.array(z.string()).default([]),
  datasource: z.object({ raw: z.object({ cuisine: text, website: text, "contact:website": text }).optional() }).optional(),
});
const foodCategories = new Map([
  ["commercial.food_and_drink.bakery", "Bakery"],
  ["catering.cafe", "Café"],
  ["catering.fast_food", "Fast food"],
  ["catering.restaurant", "Restaurant"],
  ["catering.pub", "Pub"],
  ["catering.bar", "Bar"],
  ["catering.ice_cream", "Ice cream"],
]);

function website(value: string | undefined) {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return null;
  }
  return null;
}

function distanceMeters(from: NonNullable<ExternalSearch["nearby"]>, to: z.infer<typeof point>) {
  const radians = Math.PI / 180;
  const a = Math.sin((to.lat - from.latitude) * radians / 2) ** 2 +
    Math.cos(from.latitude * radians) * Math.cos(to.lat * radians) *
    Math.sin((to.lon - from.longitude) * radians / 2) ** 2;
  return Math.round(12_742_000 * Math.asin(Math.min(1, Math.sqrt(a))));
}

export function geoapify(apiKey: string, request: typeof fetch = fetch): PlaceProvider {
  const regions = new Map<string, { value: z.infer<typeof region>; expires: number }>();

  async function get(path: string, params: Record<string, string>, signal: AbortSignal): Promise<unknown> {
    const url = new URL(path, "https://api.geoapify.com");
    url.search = new URLSearchParams({ ...params, apiKey }).toString();
    try {
      const response = await request(url, { signal, redirect: "error" });
      if (response.status === 429) throw new ApiError(429, "The place provider is rate limited. Try again later.");
      if (response.status === 401 || response.status === 403) throw new ApiError(503, "Geoapify rejected the server API key.");
      if (!response.ok) throw new ApiError(502, "The place provider is temporarily unavailable.");
      return await response.json();
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (signal.aborted) throw new ApiError(504, "External search timed out. Try a narrower search or add the place manually.");
      throw new ApiError(502, "Could not read results from the place provider.");
    }
  }

  return {
    async search({ name, city, locality, nearby, radiusKm = 3, cuisine, category }) {
      const signal = AbortSignal.timeout(7000);
      let filter: string;
      if (nearby) {
        filter = `circle:${nearby.longitude},${nearby.latitude},${Math.round(radiusKm * 1000)}`;
      } else {
        const area = [locality, city, "India"].filter(Boolean).join(", ");
        const key = area.toLowerCase();
        let resolved = regions.get(key);
        if (!resolved || resolved.expires <= Date.now()) {
          const response = await get("/v1/geocode/search", {
            text: area, ...(locality ? {} : { type: "city" }),
            filter: "countrycode:in", format: "json", limit: "1",
          }, signal);
          const candidate = z.object({ results: z.array(region) }).safeParse(response);
          if (!candidate.success || !candidate.data.results.length) return [];
          resolved = { value: candidate.data.results[0], expires: Date.now() + 60 * 60_000 };
          if (regions.size >= 50) regions.delete(regions.keys().next().value!);
          regions.set(key, resolved);
        }
        const { bbox, lat, lon } = resolved.value;
        filter = bbox && bbox.lon1 < bbox.lon2 && bbox.lat1 < bbox.lat2
          ? `rect:${bbox.lon1},${bbox.lat1},${bbox.lon2},${bbox.lat2}`
          : `circle:${lon},${lat},${locality ? 1800 : 12000}`;
      }
      const data = z.object({ features: z.array(z.object({ properties: z.unknown() })) }).safeParse(await get("/v2/places", {
        categories: category === "bakery" ? "commercial.food_and_drink.bakery" :
          category ? `catering.${category}` : "catering,commercial.food_and_drink.bakery", filter, limit: "20",
        ...(nearby && { bias: `proximity:${nearby.longitude},${nearby.latitude}` }),
        ...(name && { name }),
      }, signal));
      if (!data.success) throw new ApiError(502, "The place provider returned an unexpected response.");

      return data.data.features.flatMap(({ properties }) => {
        const result = place.safeParse(properties);
        if (!result.success || (result.data.country_code && result.data.country_code !== "in")) return [];
        const row = result.data;
        const raw = row.datasource?.raw;
        const cuisines = (raw?.cuisine ?? "").split(/[;,]/u).map(value => value.trim().replaceAll("_", " ").slice(0, 80)).filter(Boolean).slice(0, 15);
        if (cuisine && !cuisines.some(value => value.toLowerCase() === cuisine.toLowerCase())) return [];
        return [{
          provider: "geoapify" as const, providerPlaceId: row.place_id,
          name: row.name,
          type: [...foodCategories].find(([key]) => row.categories.includes(key))?.[1] ?? "Food outlet",
          city: row.city?.slice(0, 100) || "",
          locality: (row.suburb || row.neighbourhood || row.district || "").slice(0, 100),
          address: row.formatted?.slice(0, 240) || "",
          description: "",
          cuisines,
          website: website(row.website || raw?.website || raw?.["contact:website"]),
          latitude: row.lat, longitude: row.lon,
          ...(nearby && { distanceMeters: row.distance ?? distanceMeters(nearby, row) }),
        }];
      });
    },
  };
}
