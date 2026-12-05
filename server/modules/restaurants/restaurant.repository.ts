import { db } from "../../db";
import { Prisma } from "../../generated/prisma/client";
import type { Restaurant, RestaurantFilters } from "../../../shared/restaurant";

const restaurantSelect = {
  id: true,
  isIllustrative: true,
  name: true,
  type: true,
  description: true,
  address: true,
  locality: true,
  city: true,
  latitude: true,
  longitude: true,
  listingUrl: true,
  website: true,
  sources: { where: { provider: "geoapify" }, select: { provider: true } },
  cuisines: { orderBy: { cuisine: { name: "asc" } }, select: { cuisine: { select: { name: true } } } },
} satisfies Prisma.RestaurantSelect;

type RestaurantRow = Prisma.RestaurantGetPayload<{ select: typeof restaurantSelect }>;

function toRestaurant(row: RestaurantRow): Restaurant {
  return {
    id: row.id,
    ...(row.isIllustrative && { isIllustrative: true }),
    name: row.name,
    type: row.type,
    description: row.description,
    ...(row.website && { website: row.website }),
    ...(row.sources.length > 0 && { externalProvider: "geoapify" as const }),
    ...(row.listingUrl && { listingUrl: row.listingUrl }),
    ...(row.latitude !== null && row.longitude !== null && {
      coordinates: { latitude: row.latitude, longitude: row.longitude },
    }),
    location: { address: row.address, locality: row.locality, city: row.city },
    cuisines: row.cuisines.map(link => link.cuisine.name),
  };
}

function searchTerm(term: string, includeSavedNotes: boolean): Prisma.RestaurantWhereInput {
  // Prisma uses ILIKE for insensitive substring searches. Escape its wildcards.
  const contains = term.replace(/[\\%_]/gu, "\\$&");
  const match = { contains, mode: "insensitive" } as const;
  const catalog: Prisma.RestaurantWhereInput[] = [
    { name: match }, { type: match }, { description: match }, { locality: match }, { city: match },
    { cuisines: { some: { cuisine: { name: match } } } },
  ];
  if (includeSavedNotes) {
    catalog.push({ savedPlace: { is: { isSaved: true, OR: [
      { note: match }, { entries: { some: { note: match } } },
    ] } } });
  }
  return { OR: catalog };
}

export async function findRestaurants(filters: RestaurantFilters, pagination?: { skip: number; take: number }, extraWhere?: Prisma.RestaurantWhereInput) {
  const { city, locality, cuisine, order = "asc", sort = "name" } = filters;
  const terms = filters.search?.split(/\s+/u) ?? [];
  const where: Prisma.RestaurantWhereInput = {
    ...extraWhere,
    city: city ? { equals: city, mode: "insensitive" } : undefined,
    locality: locality ? { equals: locality, mode: "insensitive" } : undefined,
    cuisines: cuisine ? { some: { cuisine: { name: { equals: cuisine, mode: "insensitive" } } } } : undefined,
    AND: terms.map(term => {
      if (["cafe", "café"].includes(term.toLowerCase())) {
        return { OR: ["cafe", "café"].map(value => searchTerm(value, filters.includeSavedNotes ?? false)) };
      }
      return searchTerm(term, filters.includeSavedNotes ?? false);
    }),
  };

  if (pagination && filters.includeSavedNotes && !filters.sort && !filters.order) {
    // Page across two ordered groups so saves come first across the whole result set.
    return db.$transaction(async tx => {
      const saved = { ...where, savedPlace: { is: { isSaved: true } } };
      const countSaved = await tx.restaurant.count({ where: saved });
      const total = await tx.restaurant.count({ where });
      const first = pagination.skip < countSaved ? await tx.restaurant.findMany({
        where: saved,
        orderBy: [{ name: "asc" }, { id: "asc" }],
        select: restaurantSelect,
        ...pagination,
      }) : [];
      const remaining = pagination.take - first.length;
      const second = remaining > 0 ? await tx.restaurant.findMany({
        where: { ...where, OR: [{ savedPlace: { is: null } }, { savedPlace: { is: { isSaved: false } } }] },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        select: restaurantSelect,
        skip: Math.max(0, pagination.skip - countSaved),
        take: remaining,
      }) : [];
      return { data: [...first, ...second].map(toRestaurant), total };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  const query = db.restaurant.findMany({
    where,
    orderBy: [{ [sort]: order }, { id: "asc" }],
    select: restaurantSelect,
    ...pagination,
  });

  if (!pagination) {
    const rows = await query;
    return { data: rows.map(toRestaurant), total: rows.length };
  }

  const [rows, total] = await db.$transaction([query, db.restaurant.count({ where })], {
    isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
  });
  return { data: rows.map(toRestaurant), total };
}

export async function findRestaurant(id: string) {
  const row = await db.restaurant.findUnique({ where: { id }, select: restaurantSelect });
  return row ? toRestaurant(row) : null;
}

export function findCuisines() {
  return db.cuisine.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}

export function findLocalities() {
  return db.restaurant.groupBy({ by: ["city", "locality"], orderBy: [{ city: "asc" }, { locality: "asc" }] });
}
