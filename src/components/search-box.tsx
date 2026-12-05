import { ArrowRight, Search } from "lucide-react";

export function SearchBox({ value, action = "/search", hero = false, city, locality, cuisine, sort, order }: {
  value?: string; action?: string; hero?: boolean; city?: string; locality?: string; cuisine?: string; sort?: string; order?: string;
}) {
  return <form action={action} role="search" aria-label="Find restaurants" className={`relative mx-auto flex w-full min-w-0 items-center gap-2.5 rounded-[1.65rem] border bg-surface text-left transition-[box-shadow,border-color] focus-within:border-ink focus-within:shadow-panel ${hero ? "max-w-176 border-control/70 p-2 pl-4 sm:p-2.5 sm:pl-5" : "border-outline p-1.5 pl-3.5"}`}>
    <Search size={hero ? 22 : 19} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted" />
    <label className="min-w-0 flex-1">
      <span className="sr-only">Search places</span>
      <input name="search" type="search" maxLength={120} defaultValue={value ?? ""} key={value ?? ""}
        placeholder={hero ? "Pizza near Indiranagar" : "Search places, cuisines or saved notes"}
        className={`w-full min-w-0 rounded-lg py-2 placeholder:text-muted focus-visible:outline-offset-0 ${hero ? "text-[.96rem] sm:text-lg" : "text-base"}`} />
    </label>
    {Object.entries({ city, locality, cuisine, sort, order }).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
    <button type="submit" className={`button button-primary shrink-0 ${hero ? "min-h-12 px-3.5 sm:px-5" : "px-3.5"}`}>
      <span>{hero ? "Find places" : "Search"}</span><ArrowRight size={17} aria-hidden="true" className="hidden sm:block" />
    </button>
  </form>;
}
