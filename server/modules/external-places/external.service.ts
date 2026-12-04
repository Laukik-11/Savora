import { ApiError } from "../../middleware/api-error";
import { db } from "../../db";
import type { ExternalPlace, ExternalSearch } from "../../../shared/external-place";
import { geoapify, type PlaceProvider } from "./geoapify";
import { outletIdentity, replaceCuisines } from "../restaurants/restaurant-write.repository";

const key = process.env.GEOAPIFY_API_KEY?.trim();
const provider = key ? geoapify(key) : null;

export function externalSearchService(source: PlaceProvider | null) {
  const recent = new Map<string, { place: ExternalPlace; expires: number }>();
  return {
    async search(input: ExternalSearch) {
      if (!source) throw new ApiError(503, "Set GEOAPIFY_API_KEY on the Express server to search outside Savora.");
      const unique = new Map((await source.search(input)).map(place => [place.providerPlaceId, place]));
      const linked = await db.externalRestaurantSource.findMany({
        where: { provider: "geoapify", providerPlaceId: { in: [...unique.keys()] } },
        select: { providerPlaceId: true, restaurantId: true },
      });
      const local = new Map(linked.map(row => [row.providerPlaceId, row.restaurantId]));
      return [...unique.values()].map(({ distanceMeters, ...place }) => {
        if (recent.size >= 200) recent.delete(recent.keys().next().value!);
        recent.set(place.providerPlaceId, { place, expires: Date.now() + 15 * 60_000 });
        return { ...place, distanceMeters, existingRestaurantId: local.get(place.providerPlaceId) };
      });
    },
    reviewed(id: string) {
      const result = recent.get(id);
      if (!result || result.expires <= Date.now()) {
        throw new ApiError(409, "This place preview expired. Search again to refresh its information.");
      }
      return result.place;
    },
  };
}

export const externalPlaces = externalSearchService(provider);

export async function enrichRestaurant(restaurantId: string, place: ExternalPlace) {
  await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "restaurants" WHERE "id" = ${restaurantId} FOR UPDATE`;
    const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: restaurantId }, include: { cuisines: true } });
    const linked = await tx.externalRestaurantSource.findUnique({
      where: { restaurantId_provider: { restaurantId, provider: place.provider } },
    });
    if (linked && linked.providerPlaceId !== place.providerPlaceId) {
      throw new ApiError(409, "This restaurant is already linked to a different provider outlet.");
    }

    const source = await tx.externalRestaurantSource.upsert({
      where: { provider_providerPlaceId: { provider: place.provider, providerPlaceId: place.providerPlaceId } },
      create: { restaurantId, provider: place.provider, providerPlaceId: place.providerPlaceId },
      update: { provider: place.provider },
    });
    if (source.restaurantId !== restaurantId) throw new ApiError(409, "This provider outlet is already linked to another restaurant.");

    const data = {
      ...(!restaurant.address.trim() && place.address && { address: place.address }),
      ...(!restaurant.locality.trim() && place.locality && { locality: place.locality }),
      ...(!restaurant.website && place.website && { website: place.website }),
      ...(restaurant.latitude === null && restaurant.longitude === null && place.latitude !== null && place.longitude !== null &&
        { latitude: place.latitude, longitude: place.longitude }),
    };
    if (Object.keys(data).length) {
      await tx.restaurant.update({ where: { id: restaurantId }, data: {
        ...data, outletKey: outletIdentity({ ...restaurant, ...data }),
      } });
    }
    if (!restaurant.cuisines.length && place.cuisines.length) await replaceCuisines(tx, restaurantId, place.cuisines);
  });
}
