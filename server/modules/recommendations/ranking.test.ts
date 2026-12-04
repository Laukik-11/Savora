import assert from "node:assert/strict";
import { test } from "node:test";
import { rankRecommendations, type Candidate, type Signal } from "./ranking";

function place(id: string, cuisine: string, name = id): Candidate {
  return {
    key: `local:${id}`,
    restaurant: { id, name, type: "Restaurant", cuisines: [cuisine], description: "",
      location: { city: "Bengaluru", locality: "Indiranagar", address: id } },
  };
}
function signal(candidate: Candidate, changes: Partial<Signal>): Signal {
  return { restaurant: candidate.restaurant, restaurantId: candidate.restaurant.id, reaction: null, visits: [],
    isSaved: false, playlistCount: 0, rating: null, dishes: [], ...changes };
}

test("cold start is deterministic and strict filters reject missing coordinates", () => {
  const a = place("a", "Andhra");
  const b = place("b", "Italian");
  b.restaurant.coordinates = { latitude: 12.97, longitude: 77.64 };
  assert.deepEqual(rankRecommendations([b, a], [], {}), rankRecommendations([a, b], [], {}));
  assert.deepEqual(rankRecommendations([a, b], [], {
    cuisine: "ITALIAN", maxDistanceKm: 1, nearby: { latitude: 12.97, longitude: 77.64 },
  }).map(item => item.key), [b.key]);
  assert.deepEqual(rankRecommendations([a, b], [], { cuisine: "Missing" }), []);
});

test("explicit satisfaction drives cuisine affinity and dislikes are excluded", () => {
  const liked = place("one", "Andhra");
  const match = place("two", "Andhra");
  const neutral = place("three", "Italian");
  const disliked = place("four", "Andhra");
  const history = [
    signal(liked, { reaction: "LIKE", rating: 1 }),
    signal(disliked, { reaction: "DISLIKE", isSaved: true, rating: 5 }),
    signal(match, { visits: [{ experience: "LOVED_IT", revisit: "YES" }] }),
  ];
  const list = rankRecommendations([neutral, disliked, match], history, {});
  assert.equal(list[0].key, match.key);
  assert.ok(list[0].reasons.includes("Matches cuisines you’ve enjoyed"));
  assert.equal(list.some(item => item.key === disliked.key), false);
  assert.equal(rankRecommendations([match, neutral], history, { craving: "three" })[0].key, neutral.key);
});

test("exploration and revisits use confirmed visits and respect negative return intent", () => {
  const good = place("good", "Andhra");
  const bad = place("bad", "Andhra");
  const saved = place("saved", "Italian");
  const neutralVisit = place("neutral", "Andhra");
  const history = [
    signal(good, { visits: [{ experience: "GOOD", revisit: "YES" }] }),
    signal(bad, { reaction: "LIKE", visits: [{ experience: "LOVED_IT", revisit: "NO" }] }),
    signal(saved, { isSaved: true, playlistCount: 5 }),
    signal(neutralVisit, { visits: [{ experience: null, revisit: null }] }),
  ];
  const candidates = [good, bad, saved, neutralVisit];
  assert.deepEqual(rankRecommendations(candidates, history, { mode: "explore" }).map(item => item.key), [saved.key]);
  assert.deepEqual(rankRecommendations(candidates, history, { mode: "revisit" }).map(item => item.key), [good.key]);
  assert.equal(rankRecommendations([neutralVisit], history, {})[0].breakdown.experience, 0);
});

test("diversity favours another chain and dismissal leaves the inputs intact", () => {
  const a = place("a", "Andhra", "Chain");
  const b = place("b", "Andhra", "Chain");
  const c = place("c", "Italian", "Independent");
  assert.deepEqual(rankRecommendations([a, b, c], [], {}).map(item => item.key), [a.key, c.key, b.key]);
  assert.deepEqual(rankRecommendations([a, b, c], [], { exclude: [a.key] }).map(item => item.key), [b.key, c.key]);
});
