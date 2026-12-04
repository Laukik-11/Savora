export const reactions = ["LIKE", "DISLIKE"] as const;
export const experiences = ["LOVED_IT", "GOOD", "NOT_FOR_ME"] as const;
export const revisitIntents = ["YES", "MAYBE", "NO"] as const;
export const standouts = ["FOOD", "AMBIENCE", "PRICE", "SERVICE", "PORTION_SIZE", "LOCATION"] as const;

export type Reaction = typeof reactions[number];
export type Visit = {
  id: string;
  confirmedAt: string | null;
  experience: typeof experiences[number] | null;
  revisit: typeof revisitIntents[number] | null;
  standouts: (typeof standouts[number])[];
  feedback: string | null;
};

export type PersonalSignals = {
  reaction: Reaction | null;
  visitStatus: "WANT_TO_VISIT" | "VISITED" | null;
  visits: Visit[];
};
