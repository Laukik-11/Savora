import { randomInt } from "node:crypto";
import { RecommendationPicker } from "@/components/recommendation-picker";
import { getLibrary } from "@/lib/library";
import { getOptions } from "@/lib/restaurants";
import { getDiningPrompt } from "@/lib/dining";
import { DiningFollowup } from "@/components/dining-prompt";
import { PageIntro } from "@/components/page-intro";
import { getRecommendations } from "./actions";
import type { SearchParams } from "@/lib/search-intent";
import { pickRecommendation } from "@shared/selection";

export default async function RecommendPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const mode = params.mode === "explore" || params.mode === "revisit" || params.mode === "favourites" ? params.mode : "mix";
  const nearby = params.nearby === "1";
  const surprise = params.pick === "surprise";
  const term = (key: "city" | "locality" | "cuisine" | "avoidCuisine") => typeof params[key] === "string" ? params[key].slice(0, 120).trim() || undefined : undefined;
  const initialQuery = { mode, city: term("city"), locality: term("locality"), cuisine: term("cuisine"), avoidCuisine: term("avoidCuisine") } as const;
  const [library, options, diningPrompt, initial] = await Promise.all([
    getLibrary(), getOptions(), getDiningPrompt(),
    !nearby && (mode !== "mix" || surprise || initialQuery.avoidCuisine) ? getRecommendations(initialQuery) : undefined,
  ]);
  const initialPick = surprise && initial?.result
    ? pickRecommendation(initial.result.recommendations, new Set(), randomInt(1000) / 1000)?.key : undefined;
  return (
    <main className="page-width interior grid gap-5">
      <PageIntro title="Where should I eat?" description="Get a shortlist based on your taste, then compare places or let Savora pick one." art="chef" color="bg-lavender" />
      <DiningFollowup prompt={diningPrompt} />
      <RecommendationPicker key={JSON.stringify([initialQuery, nearby, surprise])} cuisines={options.cuisines} places={library?.places ?? []}
        initial={initial} initialQuery={initialQuery} initialPick={initialPick} nearbyEntry={nearby}
        playlists={library?.playlists.map(({ id, name }) => ({ id, name })) ?? []} />
    </main>
  );
}
