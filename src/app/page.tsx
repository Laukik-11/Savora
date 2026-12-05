import { Suspense } from "react";
import { redirect } from "next/navigation";
import { HomeContent, HomeHero } from "@/components/home-content";
import { LoadingCards } from "@/components/page-intro";
import { catalogQuery, type SearchParams } from "@/lib/search-intent";

export default async function HomePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = catalogQuery(await searchParams);
  if (query.size) redirect(`${query.has("search") ? "/search" : "/explore"}?${query}`);
  return <main className="site-width">
    <HomeHero />
    <Suspense fallback={<LoadingCards label="Loading recommendations…" />}><HomeContent /></Suspense>
  </main>;
}
