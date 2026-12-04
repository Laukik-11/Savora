import { connection } from "next/server";
import { Discover } from "@/components/discover";
import { getRestaurants } from "@/lib/restaurants";

export default async function HomePage() {
  await connection();
  const result = await getRestaurants();

  return (
    <div className="mx-auto w-[calc(100%-2rem)] max-w-260 sm:w-[calc(100%-3rem)]">
      <header className="flex items-center justify-between gap-4 py-5">
        <span className="text-3xl font-extrabold tracking-[-0.07em]">
          Savora<span className="text-accent" aria-hidden="true">.</span>
        </span>
        <span className="border border-ink bg-soft px-2.5 py-1.5 text-sm font-bold">Bengaluru</span>
      </header>
      <main>
        {result.ok ? <Discover restaurants={result.restaurants} /> : (
          <>
            <h1 className="my-5 text-display">Where should we eat?</h1>
            <p className="border border-outline bg-surface p-5" role="alert">{result.message}</p>
          </>
        )}
      </main>
      <footer className="mt-7 border-t border-outline pt-4 pb-6 text-muted">
        <small>Local preview · Sample restaurant data</small>
      </footer>
    </div>
  );
}
