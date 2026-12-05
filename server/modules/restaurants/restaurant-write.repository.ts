import type { RestaurantInput } from "../../../shared/restaurant";
import { db } from "../../db";
import { Prisma } from "../../generated/prisma/client";
import { ApiError } from "../../middleware/api-error";
import { planDining } from "../decisions/decision.repository";

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function outletIdentity({ name, city, locality, address, latitude, longitude }: Pick<RestaurantInput,
  "name" | "city" | "locality" | "address" | "latitude" | "longitude">) {
  const parts = [name, city, locality, address].map(normalize);
  if (!address.trim() && latitude !== null && longitude !== null) {
    parts.push(latitude.toFixed(5), longitude.toFixed(5));
  }
  return JSON.stringify(parts);
}

export async function writeRestaurant(input: RestaurantInput, id?: string, external?: {
  providerPlaceId: string;
  save: boolean;
  playlistId?: string;
  planId?: string;
}) {
  const { cuisines, ...details } = input;
  const outletKey = outletIdentity(input);
  try {
    return await db.$transaction(async tx => {
      if (external) {
        const linked = await tx.externalRestaurantSource.findUnique({ where: {
          provider_providerPlaceId: { provider: "geoapify", providerPlaceId: external.providerPlaceId },
        } });
        if (linked) {
          const plan = external.planId && await tx.diningIntention.findUnique({ where: { id: external.planId } });
          return plan && plan.restaurantId === linked.restaurantId ? { id: linked.restaurantId } : { duplicateId: linked.restaurantId };
        }
      }
      const candidates = await tx.restaurant.findMany({
        where: { OR: [{ outletKey }, { outletKey: null }, ...(external ? [{
          name: { equals: input.name, mode: "insensitive" as const },
          city: { equals: input.city, mode: "insensitive" as const },
        }] : [])] },
        select: { id: true, name: true, city: true, locality: true, address: true, latitude: true, longitude: true },
      });
      const duplicate = candidates.find(candidate => {
        if (candidate.id === id) return false;
        if (outletIdentity(candidate) === outletKey) return true;
        // Flag two equally named, precisely co-located pins for review even if address formats differ.
        return Boolean(external) && normalize(candidate.name) === normalize(input.name) &&
          normalize(candidate.city) === normalize(input.city) &&
          candidate.latitude !== null && candidate.longitude !== null &&
          input.latitude !== null && input.longitude !== null &&
          Math.hypot(candidate.latitude - input.latitude, candidate.longitude - input.longitude) < 0.00012;
      });
      if (duplicate) return { duplicateId: duplicate.id };

      const restaurant = id
        ? await tx.restaurant.update({ where: { id }, data: { ...details, outletKey } })
        : await tx.restaurant.create({ data: { ...details, outletKey } });
      await replaceCuisines(tx, restaurant.id, cuisines);
      if (external) {
        await tx.externalRestaurantSource.create({ data: {
          restaurantId: restaurant.id, provider: "geoapify", providerPlaceId: external.providerPlaceId,
        } });
        if (external.save || external.playlistId) {
          const saved = await tx.savedPlace.create({ data: { restaurantId: restaurant.id } });
          if (external.playlistId) {
            await tx.playlistEntry.create({ data: { savedPlaceId: saved.id, playlistId: external.playlistId } });
          }
        }
        if (external.planId) await planDining(tx, restaurant.id, external.planId);
      }
      return { id: restaurant.id };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") throw new ApiError(404, "Restaurant not found.");
      if (error.code === "P2002") {
        if (external) {
          const linked = await db.externalRestaurantSource.findUnique({ where: {
            provider_providerPlaceId: { provider: "geoapify", providerPlaceId: external.providerPlaceId },
          } });
          if (linked) {
            const plan = external.planId && await db.diningIntention.findUnique({ where: { id: external.planId } });
            return plan && plan.restaurantId === linked.restaurantId ? { id: linked.restaurantId } : { duplicateId: linked.restaurantId };
          }
        }
        const existing = await db.restaurant.findUnique({ where: { outletKey }, select: { id: true } });
        if (existing && existing.id !== id) return { duplicateId: existing.id };
        throw new ApiError(409, "A matching outlet was saved. Refresh the search and try again.");
      }
    }
    throw error;
  }
}

export async function replaceCuisines(tx: Prisma.TransactionClient, restaurantId: string, cuisines: string[]) {
  const names = new Map(cuisines.map(name => [name.toLowerCase(), name]));
  const cuisineIds: string[] = [];
  for (const [normalized, name] of [...names].sort(([a], [b]) => a.localeCompare(b))) {
    const existing = await tx.cuisine.findFirst({ where: { name: { equals: normalized, mode: "insensitive" } }, orderBy: { id: "asc" } });
    const cuisine = existing ?? await tx.cuisine.upsert({ where: { name }, create: { name }, update: { name } });
    cuisineIds.push(cuisine.id);
  }
  await tx.restaurantCuisine.deleteMany({ where: { restaurantId: restaurantId, cuisineId: { notIn: cuisineIds } } });
  await tx.restaurantCuisine.createMany({ data: cuisineIds.map(cuisineId => ({ cuisineId, restaurantId: restaurantId })), skipDuplicates: true });
}
