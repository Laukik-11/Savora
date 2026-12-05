"use client";

import { EmptyState } from "@/components/page-intro";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="page-width interior">
      <EmptyState title="Something went wrong" heading="h1">
        <p>We couldn’t display this page. Please try again.</p>
        <button type="button" className="button button-primary" onClick={retry}>Try again</button>
      </EmptyState>
    </main>
  );
}
