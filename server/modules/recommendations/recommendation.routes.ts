import { json, Router } from "express";
import { z } from "zod";
import { recommend } from "./recommendation.service";

const label = z.string().trim().min(1).max(120).optional();
const querySchema = z.strictObject({
  cuisine: label, avoidCuisine: label, craving: label, occasion: label, city: label, locality: label,
  budget: z.number().gt(0).max(100000).optional(),
  nearby: z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) }).optional(),
  maxDistanceKm: z.number().min(0.1).max(100).optional(),
  mode: z.enum(["explore", "revisit", "favourites", "mix"]).optional(),
  includeExternal: z.boolean().optional(),
  exclude: z.array(z.string().min(1).max(530)).max(100).optional(),
}).refine(query => query.maxDistanceKm === undefined || Boolean(query.nearby), {
  path: ["maxDistanceKm"],
  message: "Use your location before setting a maximum distance.",
});

export const recommendations = Router();
recommendations.post("/", json({ limit: "64kb" }), async (request, response) => {
  response.set("Cache-Control", "no-store").json(await recommend(querySchema.parse(request.body ?? {})));
});
