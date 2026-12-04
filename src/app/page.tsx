import { connection } from "next/server";
import { Discover } from "@/components/discover";
import { getRestaurants } from "@/lib/restaurants";

export default async function HomePage() {
  await connection();
  const result = await getRestaurants();

  return (
    <div className="site-container">
      <header className="site-header">
        <span className="wordmark">Savora<span aria-hidden="true">.</span></span>
        <span className="city-label">Bengaluru</span>
      </header>
      <main>
        {result.ok ? <Discover restaurants={result.restaurants} /> : (
          <>
            <h1>Where should we eat?</h1>
            <p className="service-message" role="alert">{result.message}</p>
          </>
        )}
      </main>
      <footer className="site-footer">
        <small>Local preview · Sample restaurant data</small>
      </footer>
    </div>
  );
}
