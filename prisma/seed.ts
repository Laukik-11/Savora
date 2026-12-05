import { db } from "../server/db";
import { restaurants } from "./seed-data";

async function seed() {
  for (const restaurant of restaurants) {
    // Each outlet and its cuisine assignments are written together.
    await db.$transaction(async (tx) => {
      await tx.restaurant.upsert({
        where: { id: restaurant.id },
        create: {
          id: restaurant.id,
          name: restaurant.name,
          type: restaurant.type,
          description: restaurant.description,
          listingUrl: restaurant.listingUrl,
          isIllustrative: restaurant.isIllustrative,
          ...restaurant.coordinates,
          ...restaurant.location,
        },
        update: {},
      });

      for (const name of restaurant.cuisines) {
        const cuisine = await tx.cuisine.upsert({
          where: { name },
          create: { name },
          update: {},
        });

        await tx.restaurantCuisine.upsert({
          where: {
            restaurantId_cuisineId: {
              restaurantId: restaurant.id,
              cuisineId: cuisine.id,
            },
          },
          create: { restaurantId: restaurant.id, cuisineId: cuisine.id },
          update: {},
        });
      }
    });
  }
  console.log("Sample outlets seeded. Existing records were preserved.");
}

seed()
  .catch((error: unknown) => {
    console.error("Seed failed:", error instanceof Error ? error.name : "Unknown error");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
