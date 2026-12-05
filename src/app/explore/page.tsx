import { CatalogPage } from "@/components/catalog-page";
import type { SearchParams } from "@/lib/search-intent";

export default function ExplorePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <CatalogPage path="/explore" searchParams={searchParams} />;
}
