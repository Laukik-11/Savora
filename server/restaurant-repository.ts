import { db } from "./db";
import type { Restaurant } from "../src/types/restaurant";

export async function listRestaurants(): Promise<Restaurant[]> {
  const rows = await db.restaurant.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
      description: true,
      address: true,
      locality: true,
      city: true,
      latitude: true,
      longitude: true,
      listingUrl: true,
      cuisines: {
        orderBy: { cuisine: { name: "asc" } },
        select: { cuisine: { select: { name: true } } },
      },
    },
  });

  // Database rows and API objects need not have the same shape.
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    description: row.description,
    ...(row.listingUrl && { listingUrl: row.listingUrl }),
    ...(row.latitude !== null && row.longitude !== null && {
      coordinates: { latitude: row.latitude, longitude: row.longitude },
    }),
    location: {
      address: row.address,
      locality: row.locality,
      city: row.city,
    },
    cuisines: row.cuisines.map((link) => link.cuisine.name),
  }));
}
