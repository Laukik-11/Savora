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
