import { z } from "zod";
import { reactions, experiences, revisitIntents, standouts } from "../../../shared/visit";

export const id = z.string().min(1).max(160).regex(/^[\w-]+$/u);
export const note = z.string().trim().max(500).nullable().optional();
export const name = z.string().trim().min(1).max(100);
export const url = z.string().trim().min(1).max(2048).transform((value, context) => {
  try {
    const link = new URL(value);
    if (["http:", "https:"].includes(link.protocol) && !link.username && !link.password && link.href.length <= 2048) {
      return link.href;
    }
  } catch {
    // Validation below returns the same message for unsupported and malformed URLs.
  }
  context.addIssue({ code: "custom", message: "Enter a valid HTTP or HTTPS link." });
  return z.NEVER;
});

export const saveInput = z.strictObject({
  restaurantId: id.nullish(),
  name: z.string().trim().max(120).nullish(),
  sourceUrl: url.nullish(),
  note,
}).refine(data => Boolean(data.restaurantId || data.sourceUrl), "Choose a restaurant or enter a link.");

export const personalInput = z.strictObject({
  isSaved: z.boolean().optional(),
  restaurantId: id.optional(),
  name: z.string().trim().max(120).nullish(),
  note,
  visitStatus: z.enum(["WANT_TO_VISIT", "VISITED"]).optional(),
  rating: z.int().min(1).max(5).nullable().optional(),
  dishes: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
});
export const sourceInput = z.strictObject({ url, note });
export const playlistInput = z.strictObject({ name });
export const membershipInput = z.strictObject({ note });

export const reactionInput = z.strictObject({ reaction: z.enum(reactions).nullable() });
export const visitInput = z.strictObject({ requestId: z.uuid(), repeat: z.boolean().default(false) });
export const visitFeedback = z.strictObject({
  experience: z.enum(experiences).nullable().optional(),
  revisit: z.enum(revisitIntents).nullable().optional(),
  standouts: z.array(z.enum(standouts)).max(standouts.length).transform(items => [...new Set(items)]).optional(),
  feedback: z.string().trim().max(240).nullable().optional(),
});
