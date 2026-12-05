import type { Recommendation } from "./recommendation";

export function pickRecommendation(items: Recommendation[], previouslyPicked: ReadonlySet<string>, surprise?: number) {
  const eligible = items.filter(item => !previouslyPicked.has(item.key));
  const choices = Math.min(eligible.length, 3);
  const index = surprise === undefined ? 0 : Math.min(choices - 1, Math.floor(surprise * choices));
  return eligible[index];
}
