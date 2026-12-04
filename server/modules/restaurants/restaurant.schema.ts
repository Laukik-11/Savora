import { z } from "zod";

const positiveInteger = (max: number) => z.string()
  .regex(/^[1-9]\d*$/u, "Enter a positive integer")
  .transform(Number)
  .pipe(z.int().max(max));

export const restaurantQuery = z.strictObject({
  search: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  locality: z.string().trim().min(1).max(100).optional(),
  cuisine: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(["name", "createdAt"]).optional(),
  order: z.enum(["asc", "desc"]).optional(),
  page: positiveInteger(21_474_837).optional(),
  limit: positiveInteger(100).optional(),
  includeSavedNotes: z.enum(["true", "false"]).transform(value => value === "true").optional(),
});

export const restaurantId = z.string().min(1).max(120).regex(/^[\w-]+$/u);

export const restaurantInput = z.strictObject({
  name: z.string().trim().min(1).max(120),
  type: z.string().trim().min(1).max(80),
  description: z.string().trim().max(1000),
  address: z.string().trim().min(1).max(240),
  locality: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  cuisines: z.array(z.string().trim().min(1).max(80)).max(15),
  website: z.string().trim().max(2048).pipe(z.url({ protocol: /^https?$/u }))
    .refine(value => { const parsed = new URL(value); return !parsed.username && !parsed.password; })
    .nullish(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
}).refine(place => (place.latitude === null) === (place.longitude === null), {
  message: "Enter both latitude and longitude or leave both blank.",
  path: ["latitude"],
});

export const reviewedRestaurantInput = restaurantInput.safeExtend({
  address: z.string().trim().max(240),
  locality: z.string().trim().max(100),
});
