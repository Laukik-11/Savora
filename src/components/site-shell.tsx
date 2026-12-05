"use client";

import { Bookmark, Compass, House, MapPin, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Wordmark } from "@/components/brand";

const destinations = [
  { path: "/", label: "Home", icon: House },
  { path: "/explore", label: "Explore", icon: Compass },
  { path: "/recommend", label: "Recommend", icon: Sparkles },
  { path: "/saved", label: "Saved", icon: Bookmark },
  { path: "/places/new", label: "Add a place", icon: Plus },
] as const;

function LocationLink({ city }: { city?: string | null }) {
  return <Link href={`/explore?${new URLSearchParams({ filters: "1", ...(city && { city }) })}#filters`}
    className="nav-link max-w-44" aria-label={city ? `Change location, currently ${city}` : "Choose location"} title={city || "Choose location"}>
    <MapPin size={17} aria-hidden="true" className="shrink-0" /><span className="truncate md:hidden lg:inline">{city || "Choose location"}</span>
  </Link>;
}

function CurrentLocationLink() {
  return <LocationLink city={useSearchParams().get("city")} />;
}

export function SiteNavigation() {
  const path = usePathname();
  const current = (href: string) => path === href || (href === "/explore" && path === "/search") ? "page" : undefined;

  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-60 focus:rounded-xl focus:bg-surface focus:p-3">Skip to content</a>
    <header className="border-b border-outline/70">
      <div className="site-width flex min-h-18 items-center justify-between gap-2.5 md:min-h-21">
        <Wordmark />
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex lg:gap-2">
          {destinations.slice(0, 4).map(({ path, label }) => (
            <Link key={path} href={path} className="nav-link" aria-current={current(path)}>{label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Suspense fallback={<LocationLink />}><CurrentLocationLink /></Suspense>
          <Link href="/places/new" className="button button-primary hidden shrink-0 whitespace-nowrap md:inline-flex" aria-current={current("/places/new")}>
            <Plus size={17} aria-hidden="true" /> Add a place
          </Link>
        </div>
      </div>
    </header>
    <nav aria-label="Mobile navigation" className="mobile-nav fixed inset-x-0 bottom-0 z-40 border-t border-outline bg-background md:hidden">
      <div className="mx-auto flex max-w-lg gap-1 p-1.5">
        {destinations.filter(({ path }) => path !== "/recommend").map(({ path, label, icon: Icon }) => (
          <Link key={path} href={path} className="mobile-tab" aria-current={current(path)}>
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />{label}
          </Link>
        ))}
      </div>
    </nav>
  </>;
}
