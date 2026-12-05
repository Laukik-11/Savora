"use client";

import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function DiscoverControls({ query, path, locations, cuisines, showFilters }: {
  query: string;
  path: "/search" | "/explore";
  locations: { city: string; locality: string }[];
  cuisines: string[];
  showFilters?: boolean;
}) {
  const params = new URLSearchParams(query);
  const [city, setCity] = useState(params.get("city") ?? "");
  const cities = [...new Set(locations.map(row => row.city).filter(Boolean))];
  const localities = [...new Set(locations.filter(row => !city || row.city === city).map(row => row.locality).filter(Boolean))];
  const names = ["city", "locality", "cuisine"] as const;
  const active = names.filter(name => params.has(name));
  const sort = params.has("sort") ? `${params.get("sort")}:${params.get("order") ?? "asc"}` : "";
  const remove = (name: string) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    next.delete(name);
    if (name === "city") next.delete("locality");
    return `${path}${next.size ? `?${next}` : ""}`;
  };

  return <div className="grid gap-2.5">
    <details className="panel group scroll-mt-3 px-4 py-1" id="filters" open={showFilters || undefined}>
      <summary className="flex min-h-11 list-none items-center gap-2 text-sm font-bold [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal size={17} aria-hidden="true" /> Filters and sort
        {active.length > 0 && <span className="chip" aria-label={`${active.length} active filters`}>{active.length}</span>}
        <span aria-hidden="true" className="ml-auto text-muted group-open:rotate-180">⌄</span>
      </summary>
      <form action={path} className="grid gap-3 border-t border-outline py-3 sm:grid-cols-2 lg:grid-cols-4">
        {params.has("search") && <input type="hidden" name="search" value={params.get("search") ?? ""} />}
        {([
          ["city", "City", cities], ["locality", "Neighbourhood", localities], ["cuisine", "Cuisine", cuisines],
        ] as const).map(([name, label, options]) => {
          const selected = name === "locality" && city !== (params.get("city") ?? "") ? "" : params.get(name) ?? "";
          const choices = selected && !options.includes(selected) ? [selected, ...options] : options;
          return <label className="grid min-w-0 gap-1.5 text-sm font-semibold" key={name}>
            {label}
            <select name={name} className="field" defaultValue={selected} key={name === "locality" ? city : name}
              onChange={name === "city" ? event => setCity(event.target.value) : undefined}>
              <option value="">Any {label.toLowerCase()}</option>
              {choices.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>;
        })}
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Sort
          <select name="sorting" className="field" defaultValue={sort}>
            <option value="">Saved first</option>
            <option value="name:asc">Name A–Z</option><option value="name:desc">Name Z–A</option>
            <option value="createdAt:desc">Recently added</option><option value="createdAt:asc">Oldest added</option>
          </select>
        </label>
        <button type="submit" className="button button-primary w-fit">Apply filters</button>
      </form>
    </details>
    {active.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Active filters">
      {active.map(name => <Link key={name} href={remove(name)} className="chip-link" aria-label={`Remove ${name} filter ${params.get(name)}`}>
        {params.get(name)}<X size={14} aria-hidden="true" />
      </Link>)}
    </div>}
  </div>;
}
