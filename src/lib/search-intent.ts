type Area = { city: string; locality: string };

export const searchKeys = ["search", "city", "locality", "cuisine", "sort", "order", "page", "sorting"] as const;

export type SearchParams = Record<string, string | string[] | undefined>;

export function catalogQuery(values: SearchParams) {
  const query = new URLSearchParams();
  for (const key of searchKeys) {
    const value = values[key];
    if (typeof value === "string" && value.trim()) query.set(key, value.trim());
  }
  if (!query.has("sort") && query.has("sorting")) {
    const [sort, order] = query.get("sorting")!.split(":");
    if (["name", "createdAt"].includes(sort) && ["asc", "desc"].includes(order)) {
      query.set("sort", sort);
      query.set("order", order);
    }
  }
  query.delete("sorting");
  return query;
}

const normalized = (value: string) => value.trim().toLowerCase().replace(/[.!?]+$/u, "").replace(/\s+/gu, " ");

export function interpretSearch(query: URLSearchParams, locations: Area[]) {
  const phrase = query.get("search") ?? "";
  const intent = normalized(phrase);
  const applied = new URLSearchParams(query);
  const precise = ["city", "locality", "cuisine"].some(key => query.has(key));
  if (!precise) {
    if (/^(?:show (?:me )?)?(?:restaurants|places) i liked$/u.test(intent)) return { redirect: "/saved?filter=liked", applied };
    if (/^somewhere new(?: (?:for dinner|to eat))?$/u.test(intent)) return { redirect: "/recommend?mode=explore", applied };
    if (/^(?:my |old )?favourites$/u.test(intent)) return { redirect: "/recommend?mode=favourites", applied };
    if (/^(?:surprise me|what should i eat(?: today)?)$/u.test(intent)) return { redirect: "/recommend?pick=surprise", applied };
    if (/^(?:something nearby|find places near me|restaurants nearby)$/u.test(intent)) return { redirect: "/recommend?nearby=1", applied };

    const near = phrase.match(/^(.+?)\s+near\s+(.+?)\s*[.!?]?$/iu);
    if (near) {
      const keywords = near[1].replace(/^(?:find (?:me )?|show (?:me )?)?(?:good |great )?/iu, "").trim();
      const areaName = normalized(near[2]);
      const city = locations.find(area => normalized(area.city) === areaName)?.city;
      const neighbourhood = locations.filter(area => normalized(area.locality) === areaName);
      if (city || neighbourhood.length === 1) {
        if (keywords) applied.set("search", keywords);
        else applied.delete("search");
        applied.set("city", city ?? neighbourhood[0].city);
        if (!city) applied.set("locality", neighbourhood[0].locality);
      }
    }
  }
  return { applied, redirect: undefined };
}
