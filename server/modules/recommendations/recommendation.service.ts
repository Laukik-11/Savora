import type { RecommendationQuery, RecommendationResult } from "../../../shared/recommendation";
import type { ExternalPlace, ExternalSearch } from "../../../shared/external-place";
import { db } from "../../db";
import { externalPlaces } from "../external-places/external.service";
import { findRestaurants } from "../restaurants/restaurant.repository";
import { outletIdentity } from "../restaurants/restaurant-write.repository";
import { rankRecommendations, type Candidate, type Signal } from "./ranking";

type Dependencies = {
  catalog(query: RecommendationQuery): Promise<Candidate[]>;
  signals(): Promise<Signal[]>;
  external(query: ExternalSearch): Promise<ExternalPlace[]>;
  matching?(names: string[]): Promise<Candidate[]>;
};

const dependencies: Dependencies = {
  async catalog(query) {
    const delta = query.maxDistanceKm === undefined ? undefined : query.maxDistanceKm / 110;
    const { data } = await findRestaurants({ city: query.city, locality: query.locality, cuisine: query.cuisine }, undefined, {
      isIllustrative: false,
      ...(delta !== undefined && query.nearby && { latitude: {
        gte: query.nearby.latitude - delta, lte: query.nearby.latitude + delta,
      } }),
    });
    return data.map(restaurant => ({ key: `local:${restaurant.id}`, restaurant }));
  },
  async signals() {
    const rows = await db.savedPlace.findMany({
      where: {
        restaurant: { is: { isIllustrative: false } },
        OR: [
          { reaction: { not: null } }, { rating: { not: null } }, { isSaved: true },
          { entries: { some: {} } }, { dishes: { isEmpty: false } }, { visits: { some: { voidedAt: null } } },
        ],
      },
      select: {
        restaurantId: true, reaction: true, isSaved: true, rating: true, dishes: true,
        restaurant: { select: { type: true, cuisines: { select: { cuisine: { select: { name: true } } } } } },
        visits: {
          where: { voidedAt: null },
          orderBy: [{ confirmedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }],
          select: { experience: true, revisit: true },
        },
        _count: { select: { entries: true } },
      },
    });
    return rows.flatMap(row => row.restaurantId && row.restaurant ? [{
      restaurantId: row.restaurantId, reaction: row.reaction, isSaved: row.isSaved, rating: row.rating,
      dishes: row.dishes, visits: row.visits, playlistCount: row._count.entries,
      restaurant: { type: row.restaurant.type, cuisines: row.restaurant.cuisines.map(item => item.cuisine.name) },
    }] : []);
  },
  external: query => externalPlaces.search(query),
  async matching(names) {
    if (!names.length) return [];
    const { data } = await findRestaurants({}, undefined, { name: { in: names, mode: "insensitive" } });
    return data.map(restaurant => ({ key: `local:${restaurant.id}`, restaurant }));
  },
};

function identity({ restaurant }: Candidate) {
  return outletIdentity({
    name: restaurant.name, city: restaurant.location.city, address: restaurant.location.address,
    locality: restaurant.location.locality, latitude: restaurant.coordinates?.latitude ?? null,
    longitude: restaurant.coordinates?.longitude ?? null,
  });
}

function externalCandidate(place: ExternalPlace): Candidate {
  return {
    key: `geoapify:${place.providerPlaceId}`,
    external: place,
    restaurant: {
      id: place.providerPlaceId, name: place.name, type: place.type, description: place.description,
      cuisines: place.cuisines, externalProvider: place.provider, website: place.website ?? undefined,
      location: { city: place.city, locality: place.locality, address: place.address },
      ...(place.latitude !== null && place.longitude !== null && {
        coordinates: { latitude: place.latitude, longitude: place.longitude },
      }),
    },
  };
}

function samePin(first: Candidate, second: Candidate) {
  const a = first.restaurant;
  const b = second.restaurant;
  return a.name.trim().toLowerCase() === b.name.trim().toLowerCase() &&
    a.coordinates && b.coordinates &&
    Math.hypot(a.coordinates.latitude - b.coordinates.latitude, a.coordinates.longitude - b.coordinates.longitude) < 0.00012;
}

export async function recommend(
  query: RecommendationQuery,
  source: Dependencies = dependencies,
): Promise<RecommendationResult> {
  // Keep a local identity index when external expansion is enabled so a linked
  // or co-located outlet cannot bypass a dislike or a rejected location filter.
  const mayExpand = query.includeExternal && query.mode !== "revisit" && query.mode !== "favourites" && (query.city || query.nearby);
  const [catalog, signals] = await Promise.all([source.catalog(query), source.signals()]);
  const warnings: string[] = [];
  if (query.budget !== undefined) warnings.push(`Budget of ₹${query.budget} per person is unverified. Savora has no reliable price data.`);
  const local = rankRecommendations(catalog, signals, query);
  let recommendations = local;
  const relevant = local.filter(result => (!query.craving || result.breakdown.craving > 0) &&
    (!query.occasion || result.breakdown.occasion > 0));
  if (mayExpand && (local.length < 6 || relevant.length < 3)) {
    try {
      const craving = query.craving?.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
      const category = craving?.match(/\b(bakery|pastr(?:y|ies))\b/u) ? "bakery"
        : craving?.match(/\b(cafe|coffee)\b/u) ? "cafe"
        : craving?.includes("ice cream") ? "ice_cream" : undefined;
      const places = await source.external({
        city: query.city, locality: query.locality, nearby: query.nearby, radiusKm: query.maxDistanceKm,
        cuisine: query.cuisine, category,
      });
      const duplicates = await source.matching?.(places.map(place => place.name)) ?? [];
      const seen = new Set([...catalog, ...duplicates].map(identity));
      const candidates = [...catalog];
      for (const place of places) {
        if (place.existingRestaurantId) continue;
        const candidate = externalCandidate(place);
        const key = identity(candidate);
        if (seen.has(key) || [...duplicates, ...candidates].some(existing => samePin(existing, candidate))) continue;
        seen.add(key);
        candidates.push(candidate);
      }
      recommendations = rankRecommendations(candidates, signals, query);
    } catch {
      warnings.push("External search is unavailable. Showing matches from Savora’s catalog.");
    }
  }
  if (query.occasion && !recommendations.some(result => result.breakdown.occasion > 0)) {
    warnings.push("Occasion fit is unverified in the available descriptions.");
  }
  if (query.craving && recommendations.length && !recommendations.some(result => result.breakdown.craving > 0)) {
    warnings.push("No result explicitly matches your craving. Showing alternatives within your filters.");
  }
  return { recommendations, warnings };
}
