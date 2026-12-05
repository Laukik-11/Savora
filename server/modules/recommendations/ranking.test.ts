import assert from "node:assert/strict";
import { test } from "node:test";
import { rankRecommendations, type Candidate, type Signal } from "./ranking";
import { pickRecommendation } from "../../../shared/selection";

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

test("food terms tolerate accents, punctuation and plurals without matching substrings", () => {
  const tea = place("tea", "Indian", "Café with Masala-Tea and pastries");
  const steak = place("steak", "French", "Steakhouse");
  const candidates = [tea, steak];
  const results = rankRecommendations(candidates, [], { craving: "masala téa" });
  assert.equal(results[0].key, tea.key);
  assert.ok(results[0].breakdown.craving > 0);
  assert.equal(rankRecommendations(candidates, [], { craving: "tea" }).find(item => item.key === steak.key)?.breakdown.craving, 0);
  assert.ok(rankRecommendations([tea], [], { craving: "pastry" })[0].breakdown.craving > 0);
});

test("demo data is excluded and visit explanations only use actual feedback", () => {
  const sample = place("sample", "Andhra");
  sample.restaurant.isIllustrative = true;
  const rated = place("rated", "Andhra");
  const feedback = place("feedback", "Italian");
  const liked = place("liked", "Continental");
  const history = [
    signal(rated, { rating: 5, visits: [{ experience: null, revisit: null }] }),
    signal(feedback, { rating: 1, visits: [{ experience: "LOVED_IT", revisit: null }] }),
    signal(liked, { reaction: "LIKE" }),
  ];
  const candidates = [sample, rated, feedback, liked];
  const results = rankRecommendations(candidates, history, { mode: "favourites" });
  assert.deepEqual(new Set(results.map(item => item.key)), new Set([rated.key, feedback.key, liked.key]));
  assert.ok(results.find(item => item.key === rated.key)?.reasons.includes("You rated this place 5/5"));
  assert.ok(results.find(item => item.key === feedback.key)?.reasons.includes("You left positive feedback on a visit"));
  assert.equal(rankRecommendations(candidates, history, { avoidCuisine: "Italian" }).some(item => item.key === feedback.key), false);
  assert.equal(rankRecommendations(candidates, history, {}).some(item => item.key === sample.key), false);
});

test("pick and surprise only use remaining eligible recommendations", () => {
  const candidates = [place("a", "Indian"), place("b", "Italian"), place("c", "French"), place("d", "Chinese")];
  const items = rankRecommendations(candidates, [], { exclude: ["local:a"] });
  assert.equal(pickRecommendation(items, new Set())?.key, "local:b");
  assert.equal(pickRecommendation(items, new Set(["local:b"]), 0.9)?.key, "local:d");
  assert.equal(pickRecommendation(items, new Set(["local:b", "local:c", "local:d"])), undefined);
});
