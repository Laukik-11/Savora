import { Router, json } from "express";
import { z } from "zod";
import { externalPlaces, enrichRestaurant } from "./external.service";
import { restaurantId, reviewedRestaurantInput } from "../restaurants/restaurant.schema";
import { writeRestaurant } from "../restaurants/restaurant-write.repository";

const label = z.string().trim().min(1).max(120);
const providerPlaceId = z.string().min(1).max(512);
const searchInput = z.strictObject({
  name: label.optional(), city: label.optional(), locality: label.optional(),
  radiusKm: z.number().min(0.1).max(100).optional(),
  nearby: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).optional(),
}).refine(query => Boolean(query.city || query.nearby), "Enter a city or choose a location.");
const importInput = z.strictObject({
  providerPlaceId,
  restaurant: reviewedRestaurantInput,
  save: z.boolean().default(true),
  playlistId: restaurantId.optional(),
  planId: z.uuid().optional(),
});

export function createExternalRouter(places = externalPlaces) {
  const external = Router();
  external.use(json({ limit: "16kb" }));
  external.post("/search", async (request, response) => {
    response.set("Cache-Control", "no-store").json(await places.search(searchInput.parse(request.body)));
  });

  external.post("/import", async (request, response) => {
    const input = importInput.parse(request.body);
    places.reviewed(input.providerPlaceId);
    const result = await writeRestaurant(input.restaurant, undefined, input);
    if ("duplicateId" in result) {
      response.status(409).json({ error: { message: "This outlet already exists.", duplicateId: result.duplicateId } });
      return;
    }
    response.status(201).json(result);
  });

  external.post("/enrich/:id", async (request, response) => {
    const id = restaurantId.parse(request.params.id);
    const body = z.strictObject({ providerPlaceId }).parse(request.body);
    await enrichRestaurant(id, places.reviewed(body.providerPlaceId));
    response.status(204).end();
  });
  return external;
}

export const external = createExternalRouter();
