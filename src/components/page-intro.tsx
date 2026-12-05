import type { ReactNode } from "react";
import { FoodArt, type Art } from "@/components/food-art";

export function PageIntro({ title, description, art, color = "bg-soft", action }: {
  title: string; description?: string; art?: Art; color?: string; action?: ReactNode;
}) {
  return <header className={`relative isolate flex min-h-34 items-center justify-between gap-3 overflow-hidden rounded-bento px-5 py-5 sm:min-h-42 sm:px-8 ${color}`}>
    <div className="z-10 grid min-w-0 gap-2.5">
      <h1 className="text-display wrap-break-word">{title}</h1>
      {description && <p className="max-w-lg text-sm leading-relaxed text-ink sm:text-base">{description}</p>}
      {action}
    </div>
    {art && <FoodArt art={art} className="w-[27%] max-w-48 shrink-0 sm:-my-6" />}
  </header>;
}

export function EmptyState({ title, children, art = "empty", heading: Heading = "h2" }: {
  title: string; children?: ReactNode; art?: Art; heading?: "h1" | "h2" | "h3";
}) {
  return <div className="panel grid justify-items-center gap-2 px-5 py-7 text-center sm:py-10">
    <FoodArt art={art} className="-mb-2 w-32" />
    <Heading className="text-2xl leading-tight font-bold tracking-tight">{title}</Heading>
    {children && <div className="grid max-w-lg justify-items-center gap-3 text-sm leading-relaxed text-muted">{children}</div>}
  </div>;
}

export function LoadingCards({ label = "Loading places…" }: { label?: string }) {
  return <div role="status" aria-label={label} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {[0, 1, 2].map(index => <div key={index} aria-hidden="true" className="skeleton h-36 border border-outline/60" />)}
  </div>;
}
