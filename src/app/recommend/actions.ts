"use server";

import type { RecommendationQuery, RecommendationResult } from "@shared/recommendation";

export async function getRecommendations(query: RecommendationQuery): Promise<{ error: string; result?: RecommendationResult }> {
  try {
    const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    const response = await fetch(new URL("/recommendations", base), {
      method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(query), signal: AbortSignal.timeout(10000),
    });
    const data = await response.json();
    if (!response.ok) return { error: data.error?.details?.[0]?.message ?? data.error?.message ?? "Couldn’t load recommendations." };
    return { error: "", result: data };
  } catch {
    return { error: "Couldn’t reach recommendations. Try again shortly." };
  }
}
