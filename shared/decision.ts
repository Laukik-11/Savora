export type DiningPrompt = {
  id: string;
  restaurantId: string;
  restaurant: { name: string; locality: string };
};

export type DiningAnswer = "yes" | "not-yet" | "changed-plans";
export type DiningConfirmation = { restaurantId: string; visitId: string | null };
