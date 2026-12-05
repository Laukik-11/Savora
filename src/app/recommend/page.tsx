import Link from "next/link";
import { RecommendationPicker } from "@/components/recommendation-picker";
import { getLibrary } from "@/lib/library";
import { getOptions } from "@/lib/restaurants";
import { getDiningPrompt } from "@/lib/dining";
import { DiningFollowup } from "@/components/dining-prompt";

export default async function RecommendPage() {
  const [library, options, diningPrompt] = await Promise.all([getLibrary(), getOptions(), getDiningPrompt()]);
  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-260 gap-5 py-6">
      <nav aria-label="Main" className="flex flex-wrap gap-4 font-bold text-accent">
        <Link href="/">← Discover</Link><Link href="/saved">Saved</Link>
      </nav>
      <h1 className="text-display">Where should I eat?</h1>
      <DiningFollowup prompt={diningPrompt} />
      <RecommendationPicker cuisines={options.cuisines} places={library?.places ?? []}
        playlists={library?.playlists.map(({ id, name }) => ({ id, name })) ?? []} />
    </main>
  );
}
