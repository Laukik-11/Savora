import Link from "next/link";
import { EmptyState } from "@/components/page-intro";

export default function NotFound() {
  return (
    <main className="form-width interior">
      <EmptyState title="Place not found" heading="h1"><Link href="/explore" className="button button-primary">Explore places</Link></EmptyState>
    </main>
  );
}
