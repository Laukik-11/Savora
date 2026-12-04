"use client";

// This interactive fallback is a Client Component; the page stays on the server.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="site-container">
      <section className="introduction">
        <h1>Something went wrong.</h1>
        <p className="intro-copy">We couldn’t display this page. Please try again.</p>
        <button className="retry-button" onClick={() => retry()}>Try again</button>
      </section>
    </main>
  );
}
