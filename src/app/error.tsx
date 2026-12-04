"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-260 sm:w-[calc(100%-3rem)]">
      <section className="mt-3 mr-1 border-2 border-ink bg-highlight p-[clamp(20px,5vw,48px)] shadow-panel">
        <h1 className="text-display">Something went wrong.</h1>
        <p>We couldn’t display this page. Please try again.</p>
        <button
          className="mt-5 min-h-11 cursor-pointer border border-ink bg-accent px-3 py-2 font-bold text-surface"
          onClick={() => retry()}
        >
          Try again
        </button>
      </section>
    </main>
  );
}
