"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type FormEvent } from "react";

const field = "min-h-11 border border-ink bg-surface px-3 py-2 text-sm";
const names = ["search", "city", "locality", "cuisine"] as const;

export function DiscoverControls({ query, cities, localities, cuisines }: {
  query: string;
  cities: string[];
  localities: string[];
  cuisines: string[];
}) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const params = new URLSearchParams(query);

  useEffect(() => {
    function cancelSearch() {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    }

    function restoreControls() {
      cancelSearch();
      const current = new URLSearchParams(window.location.search);
      const form = formRef.current;
      if (!form) return;
      for (const name of names) {
        const control = form.elements.namedItem(name);
        if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
          control.value = current.get(name) ?? "";
        }
      }
      const sort = form.elements.namedItem("sorting");
      if (sort instanceof HTMLSelectElement) {
        sort.value = current.has("sort") ? `${current.get("sort")}:${current.get("order") ?? "asc"}` : "";
      }
    }

    window.addEventListener("popstate", restoreControls);
    return () => {
      cancelSearch();
      window.removeEventListener("popstate", restoreControls);
    };
  }, []);

  function navigate(form: HTMLFormElement, debounce: boolean) {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    const values = new FormData(form);
    const next = new URLSearchParams();
    for (const name of names) {
      const value = String(values.get(name) ?? "").trim();
      if (value) next.set(name, value);
    }
    const [sort, order] = String(values.get("sorting") ?? "").split(":");
    if (sort && order) {
      next.set("sort", sort);
      next.set("order", order);
    }
    const target = next.toString();
    function update() {
      timer.current = null;
      if (target !== window.location.search.slice(1)) {
        startTransition(() => router.replace(target ? `/?${target}` : "/", { scroll: false }));
      }
    }
    if (debounce) timer.current = setTimeout(update, 350);
    else update();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(event.currentTarget, false);
  }

  return (
    <section className="mt-3 mr-1 mb-9 border-2 border-ink bg-highlight p-[clamp(20px,5vw,48px)] shadow-panel" aria-labelledby="page-title">
      <h1 className="text-display" id="page-title">Where should we eat?</h1>
      <form ref={formRef} action="/" className="mt-7 flex flex-wrap items-end gap-3" onSubmit={submit}>
        <label className="grid min-w-0 basis-full gap-1.5 text-sm font-bold">
          Search Bengaluru places
          <input className={`${field} w-full font-normal`} type="search" name="search" maxLength={120}
            defaultValue={params.get("search") ?? ""} placeholder="Try biryani, café, or Indiranagar"
            onChange={event => { if (event.target.form) navigate(event.target.form, true); }} />
        </label>
        {([
          ["city", "City", cities], ["locality", "Neighbourhood", localities], ["cuisine", "Cuisine", cuisines],
        ] as const).map(([name, label, options]) => {
          const selected = params.get(name);
          const choices = selected && !options.includes(selected) ? [selected, ...options] : options;
          return (
          <label className="grid gap-1.5 text-sm font-bold" key={name}>
            {label}
            <select className={field} name={name} defaultValue={params.get(name) ?? ""}
              onChange={event => {
                const form = event.target.form;
                if (!form) return;
                const neighbourhood = form.elements.namedItem("locality");
                if (name === "city" && neighbourhood instanceof HTMLSelectElement) neighbourhood.value = "";
                navigate(form, false);
              }}>
              <option value="">Any {label.toLowerCase()}</option>
              {choices.map(option =>
                <option key={option}>{option}</option>,
              )}
            </select>
          </label>
          );
        })}
        <label className="grid gap-1.5 text-sm font-bold">
          Sort
          <select className={field} name="sorting"
            defaultValue={params.has("sort") ? `${params.get("sort")}:${params.get("order") ?? "asc"}` : ""}
            onChange={event => { if (event.target.form) navigate(event.target.form, false); }}>
            <option value="">Saved first</option>
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
            <option value="createdAt:desc">Recently added</option>
            <option value="createdAt:asc">Oldest added</option>
          </select>
        </label>
        <button className="min-h-11 cursor-pointer border border-ink bg-accent px-3 py-2 font-bold text-surface" type="submit">Find places</button>
        <span role="status" className="text-sm">{pending ? "Updating results…" : ""}</span>
      </form>
    </section>
  );
}
