import type { Visit } from "@shared/visit";

export const experienceLabels = { LOVED_IT: "Loved it", GOOD: "Good", NOT_FOR_ME: "Not for me" } satisfies Record<NonNullable<Visit["experience"]>, string>;
export const revisitLabels = { YES: "Yes", MAYBE: "Maybe", NO: "No" } satisfies Record<NonNullable<Visit["revisit"]>, string>;
export const standoutLabels = {
  FOOD: "Food", AMBIENCE: "Ambience", PRICE: "Price", SERVICE: "Service", PORTION_SIZE: "Portion size", LOCATION: "Location",
} satisfies Record<Visit["standouts"][number], string>;
