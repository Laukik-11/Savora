import type { Restaurant } from "../src/types/restaurant";

// Illustrative fixtures for learning, not verified business information.
// The two Meghana entries demonstrate separate outlet identities.
export const restaurants: Restaurant[] = [
  {
    id: "meghana-koramangala",
    name: "Meghana Foods",
    type: "Casual dining",
    cuisines: ["Andhra", "South Indian"],
    location: {
      locality: "Koramangala",
      city: "Bengaluru",
      address: "Sample address — Koramangala",
    },
    description: "A place for a long lunch, a shared table, and a biryani craving.",
  },
  {
    id: "meghana-indiranagar",
    name: "Meghana Foods",
    type: "Casual dining",
    cuisines: ["Andhra", "South Indian"],
    location: {
      locality: "Indiranagar",
      city: "Bengaluru",
      address: "Sample address — Indiranagar",
    },
    description: "Another outlet, another neighborhood. A separate place to remember.",
  },
  {
    id: "little-leaf-jayanagar",
    name: "Little Leaf Café",
    type: "Café",
    cuisines: ["Continental", "Italian"],
    location: {
      locality: "Jayanagar",
      city: "Bengaluru",
      address: "Sample address — Jayanagar",
    },
    description: "Slow mornings, a fresh cup of coffee, and nowhere else to be.",
  },
  {
    id: "tamarind-table-malleswaram",
    name: "The Tamarind Table",
    type: "Casual dining",
    cuisines: ["Karnataka", "South Indian"],
    location: {
      locality: "Malleswaram",
      city: "Bengaluru",
      address: "Sample address — Malleswaram",
    },
    description: "Comforting flavors for the days when you want something familiar.",
  },
];
