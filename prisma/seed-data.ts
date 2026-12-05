import type { Restaurant } from "../shared/restaurant";

// Illustrative fixtures for learning, not verified business information.
// The two Meghana entries demonstrate separate outlet identities.
export const restaurants: Restaurant[] = [
  {
    id: "meghana-koramangala",
    isIllustrative: true,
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
    isIllustrative: true,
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
    isIllustrative: true,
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
    isIllustrative: true,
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

// Named outlets from operator or tourism listings. Coordinates are optional.
restaurants.push(
  {
    id: "toit-indiranagar",
    name: "Toit",
    type: "Brewpub",
    cuisines: ["Pizza", "Pub food"],
    location: { locality: "Indiranagar", city: "Bengaluru", address: "100 Feet Road, Indiranagar" },
    description: "Brewpub serving house beers and food on 100 Feet Road.",
    listingUrl: "https://toit.in/restaurant/toit-bangalore/",
    // https://aroundus.com/p/172600818-toit
    coordinates: { latitude: 12.97941, longitude: 77.64063 },
  },
  {
    id: "truffles-koramangala",
    name: "Truffles",
    type: "Casual dining",
    cuisines: ["Burgers", "American"],
    location: { locality: "Koramangala", city: "Bengaluru", address: "93/A, 4th B Cross Road, 5th Block" },
    description: "Casual dining in the Apex Building in Koramangala.",
    listingUrl: "https://www.truffles.co.in/",
    // https://aroundus.com/p/172234293-truffles
    coordinates: { latitude: 12.93356, longitude: 77.61432 },
  },
  {
    id: "taaza-thindi-jayanagar",
    name: "Taaza Thindi",
    type: "Quick bites",
    cuisines: ["South Indian"],
    location: { locality: "Jayanagar", city: "Bengaluru", address: "26th Main Road, 4th Block" },
    description: "South Indian breakfast and quick bites in Jayanagar.",
    listingUrl: "https://cdn.kstdc.co/uploads/2020/01/Bengaluru_Pocket_Hi_Res_compressed.pdf#page=30",
  },
);
