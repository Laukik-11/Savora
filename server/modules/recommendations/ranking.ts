import type { Restaurant } from "../../../shared/restaurant";
import type { Recommendation, RecommendationQuery } from "../../../shared/recommendation";

export type Signal = {
  restaurant: Pick<Restaurant, "cuisines" | "type">;
  restaurantId: string;
  reaction: "LIKE" | "DISLIKE" | null;
  isSaved: boolean;
  playlistCount: number;
  rating: number | null;
  dishes: string[];
  visits: { experience: "LOVED_IT" | "GOOD" | "NOT_FOR_ME" | null; revisit: "YES" | "MAYBE" | "NO" | null }[];
};

export type Candidate = Pick<Recommendation, "key" | "restaurant" | "external">;

export const weights = {
  craving: 4, occasion: 2, cuisineAffinity: 2, categoryAffinity: 1,
  experience: 3, distance: 1.5, interest: 0.75, novelty: 0.5,
};

const experience = { LOVED_IT: 1, GOOD: 0.5, NOT_FOR_ME: -1 };
const revisit = { YES: 1, MAYBE: 0, NO: -1 };
const mean = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function satisfaction(signal: Signal) {
  if (signal.reaction) return signal.reaction === "LIKE" ? 1 : -1;
  // A return decision usually summarizes the same experience, so count at most one signal per visit.
  const feedback = signal.visits.flatMap(visit => visit.revisit
    ? [revisit[visit.revisit]]
    : visit.experience ? [experience[visit.experience]] : []);
  return feedback.length ? mean(feedback) : signal.rating == null ? 0 : (signal.rating - 3) / 2;
}

function affinity(signals: Signal[], labels: (restaurant: Signal["restaurant"]) => string[]) {
  const totals = new Map<string, { sum: number; count: number }>();
  for (const signal of signals) {
    const score = satisfaction(signal);
    if (!score) continue;
    for (const label of new Set(labels(signal.restaurant).map(normalize).filter(Boolean))) {
      const item = totals.get(label) ?? { sum: 0, count: 0 };
      totals.set(label, { sum: item.sum + score, count: item.count + 1 });
    }
  }
  return new Map([...totals].map(([label, item]) => [label, item.sum / (item.count + 1)]));
}

function distance(from: NonNullable<RecommendationQuery["nearby"]>, to: NonNullable<Restaurant["coordinates"]>) {
  const radians = Math.PI / 180;
  const h = Math.sin((to.latitude - from.latitude) * radians / 2) ** 2 +
    Math.cos(from.latitude * radians) * Math.cos(to.latitude * radians) *
    Math.sin((to.longitude - from.longitude) * radians / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function termsMatch(terms: string, searchable: string) {
  const requested = normalize(terms);
  if (!requested) return false;
  const singular = (token: string) => token.endsWith("ies") ? `${token.slice(0, -3)}y`
    : token.length > 3 && token.endsWith("s") && !token.endsWith("ss") ? token.slice(0, -1) : token;
  const tokens = new Set(normalize(searchable).split(" ").map(singular));
  return requested.split(" ").every(term => tokens.has(singular(term)));
}

export function rankRecommendations(
  candidates: Candidate[],
  signals: Signal[],
  query: RecommendationQuery,
  limit = 6,
  scoringWeights = weights,
): Recommendation[] {
  const byId = new Map(signals.map(signal => [signal.restaurantId, signal]));
  const cuisines = affinity(signals, restaurant => restaurant.cuisines);
  const categories = affinity(signals, restaurant => [restaurant.type]);
  const dismissed = new Set(query.exclude);
  const ranked = candidates.flatMap(candidate => {
    const { restaurant, key } = candidate;
    const signal = candidate.external ? undefined : byId.get(restaurant.id);
    const km = query.nearby && restaurant.coordinates ? distance(query.nearby, restaurant.coordinates) : undefined;
    const visited = Boolean(signal?.visits.length);
    const personal = signal ? satisfaction(signal) : 0;
    const returnIntent = signal?.visits.find(visit => visit.revisit)?.revisit;
    const cuisine = restaurant.cuisines.map(normalize);
    if (restaurant.isIllustrative || dismissed.has(key) || signal?.reaction === "DISLIKE" ||
        (query.cuisine && !cuisine.includes(normalize(query.cuisine))) ||
        (query.avoidCuisine && (!cuisine.length || cuisine.includes(normalize(query.avoidCuisine)))) ||
        (query.city && normalize(query.city) !== normalize(restaurant.location.city)) ||
        (query.locality && normalize(query.locality) !== normalize(restaurant.location.locality)) ||
        (query.maxDistanceKm !== undefined && (km === undefined || km > query.maxDistanceKm)) ||
        (query.mode === "explore" && visited) ||
        (query.mode === "revisit" && (!visited || personal <= 0 || returnIntent === "NO")) ||
        (query.mode === "favourites" && (personal <= 0 || (signal?.reaction !== "LIKE" && returnIntent === "NO")))) return [];

    const craving = Number(Boolean(query.craving && termsMatch(query.craving, [
      restaurant.name, restaurant.type, restaurant.description, ...restaurant.cuisines, ...(signal?.dishes ?? []),
    ].join(" "))));
    const occasion = Number(Boolean(query.occasion && termsMatch(query.occasion, restaurant.description)));
    const cuisineAffinity = mean(cuisine.map(label => cuisines.get(label) ?? 0));
    const components = {
      craving, occasion, cuisineAffinity, categoryAffinity: categories.get(normalize(restaurant.type)) ?? 0,
      experience: personal > 0 && (signal?.visits.length ?? 0) > 1 ? Math.min(1, personal * 1.1) : personal,
      distance: km === undefined ? 0 : 1 / (1 + km),
      interest: signal?.isSaved || signal?.playlistCount ? 1 : 0,
      novelty: visited ? 0 : 1,
    };
    const breakdown = Object.fromEntries(Object.entries(components).map(([name, value]) => [
      name, value * scoringWeights[name as keyof typeof weights],
    ]));
    const reasons = [
      ...(craving ? ["Matches your current craving"] : []),
      ...(query.cuisine ? [`Matches your ${query.cuisine} filter`] : []),
      ...(occasion ? ["Your occasion matches the catalog description"] : []),
      ...(signal?.reaction === "LIKE" ? ["You liked this restaurant"] : []),
      ...(visited && personal > 0 && !signal?.reaction && signal?.visits.some(visit => visit.experience || visit.revisit)
        ? ["You left positive feedback on a visit"] : []),
      ...(personal > 0 && !signal?.reaction && signal?.rating != null &&
        !signal.visits.some(visit => visit.experience || visit.revisit)
        ? [`You rated this place ${signal.rating}/5`] : []),
      ...(cuisineAffinity > 0 ? ["Matches cuisines you’ve enjoyed"] : []),
      ...(components.categoryAffinity > 0 ? ["Similar to the types of places you’ve liked"] : []),
      ...(components.interest && !visited ? ["Saved or on a playlist, with no visit recorded"] : []),
      ...(km !== undefined && km <= 5 ? ["Near your selected location"] : []),
    ];
    if (!reasons.length) {
      reasons.push(visited ? "A place you’ve visited before" : candidate.external ? "A new match from Geoapify" : "No visit recorded for this catalog outlet");
    }
    return [{ ...candidate, reasons: reasons.slice(0, 3), distanceKm: km, breakdown,
      score: Object.values(breakdown).reduce((a, b) => a + b, 0) }];
  }).sort((first, second) => second.score - first.score || first.key.localeCompare(second.key));

  // Apply a small repeat penalty after ranking so strong matches still win.
  const result: Recommendation[] = [];
  const chains = new Map<string, number>();
  const cuisineCounts = new Map<string, number>();
  const diversity = (entry: typeof ranked[number]) => 1.5 * (chains.get(normalize(entry.restaurant.name)) ?? 0) +
    0.35 * (cuisineCounts.get(normalize(entry.restaurant.cuisines[0] ?? "")) ?? 0);
  while (result.length < limit && ranked.length) {
    let best = 0;
    for (let i = 1; i < ranked.length; i++) {
      if (ranked[i].score - diversity(ranked[i]) > ranked[best].score - diversity(ranked[best])) best = i;
    }
    const selected = ranked.splice(best, 1)[0];
    const chain = normalize(selected.restaurant.name);
    const cuisine = normalize(selected.restaurant.cuisines[0] ?? "");
    const adjustment = diversity(selected);
    chains.set(chain, (chains.get(chain) ?? 0) + 1);
    if (cuisine) cuisineCounts.set(cuisine, (cuisineCounts.get(cuisine) ?? 0) + 1);
    result.push({
      key: selected.key, restaurant: selected.restaurant, external: selected.external,
      reasons: selected.reasons, distanceKm: selected.distanceKm,
      breakdown: { ...selected.breakdown, diversity: -adjustment },
    });
  }
  return result;
}
