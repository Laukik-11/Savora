import { CatalogPage } from "@/components/catalog-page";
import type { SearchParams } from "@/lib/search-intent";

export default function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <CatalogPage path="/search" searchParams={searchParams} />;
}
