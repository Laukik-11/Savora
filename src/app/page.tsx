import { connection } from "next/server";
import Link from "next/link";
import { Discover } from "@/components/discover";
import { getRestaurants } from "@/lib/restaurants";
import { getLibrary } from "@/lib/library";

export default async function HomePage() {
  await connection();
  const [result, library] = await Promise.all([getRestaurants(), getLibrary()]);

  return (
    <div className="mx-auto w-[calc(100%-2rem)] max-w-260 sm:w-[calc(100%-3rem)]">
      <header className="flex items-center justify-between gap-4 py-5">
        <span className="text-3xl font-extrabold tracking-[-0.07em]">
          Savora<span className="text-accent" aria-hidden="true">.</span>
        </span>
        <nav className="flex items-center gap-3" aria-label="Main">
          <Link href="/saved" className="font-bold text-accent">Saved</Link>
          <span className="border border-ink bg-soft px-2.5 py-1.5 text-sm font-bold">Bengaluru</span>
        </nav>
      </header>
      <main>
        {result.ok ? <Discover restaurants={result.restaurants} saved={library?.places.flatMap(place => place.restaurantId ? [{
          restaurantId: place.restaurantId,
          notes: [place.note, ...library.playlists.flatMap(playlist => playlist.entries
            .filter(entry => entry.savedPlaceId === place.id).map(entry => entry.note))]
            .filter((note): note is string => Boolean(note)),
          savedNote: place.note,
        }] : []) ?? []} /> : (
          <>
            <h1 className="my-5 text-display">Where should we eat?</h1>
            <p className="border border-outline bg-surface p-5" role="alert">{result.message}</p>
          </>
        )}
      </main>
      <footer className="mt-7 border-t border-outline pt-4 pb-6 text-muted">
        <small>Bengaluru pilot · Includes sample listings</small>
      </footer>
    </div>
  );
}
