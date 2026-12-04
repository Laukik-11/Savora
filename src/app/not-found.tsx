import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-180 gap-4 py-8">
      <h1 className="text-display">Place not found</h1>
      <Link href="/" className="w-fit font-bold text-accent">← Discover</Link>
    </main>
  );
}
