import Link from "next/link";
import { RecommendationPicker } from "@/components/recommendation-picker";
import { getLibrary } from "@/lib/library";
import { getOptions } from "@/lib/restaurants";

export default async function RecommendPage() {
  const [library, options] = await Promise.all([getLibrary(), getOptions()]);
  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-260 gap-5 py-6">
      <nav aria-label="Main" className="flex flex-wrap gap-4 font-bold text-accent">
        <Link href="/">← Discover</Link><Link href="/saved">Saved</Link>
      </nav>
      <h1 className="text-display">Where should I eat?</h1>
      <RecommendationPicker cuisines={options.cuisines} places={library?.places ?? []}
        playlists={library?.playlists.map(({ id, name }) => ({ id, name })) ?? []} />
    </main>
  );
}
