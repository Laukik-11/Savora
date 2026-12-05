import { LoadingCards } from "@/components/page-intro";

export default function Loading() {
  return <main className="page-width interior grid gap-5">
    <div aria-hidden="true" className="skeleton h-20 max-w-lg" />
    <LoadingCards />
  </main>;
}
