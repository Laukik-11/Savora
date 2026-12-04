"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";

type Result = { error: string; saved?: boolean; link?: { href: string; label: string } };

export function LibraryForm({ action, label, children, confirmation }: {
  action: (previous: Result, form: FormData) => Promise<Result>;
  label: string;
  children: ReactNode;
  confirmation?: string;
}) {
  const [state, submit, pending] = useActionState(action, { error: "" });
  const form = useRef<HTMLFormElement>(null);
  const draft = useRef<FormData | null>(null);

  useEffect(() => {
    if (!state.error || !draft.current || !form.current) return;
    for (const [name, value] of draft.current) {
      const control = form.current.elements.namedItem(name);
      if (typeof value === "string" && (control instanceof HTMLInputElement ||
          control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement)) {
        control.value = value;
      }
    }
  }, [state]);

  return (
    <form ref={form} action={submit} className="grid gap-2" onSubmit={event => {
      if (confirmation && !window.confirm(confirmation)) event.preventDefault();
      else draft.current = new FormData(event.currentTarget);
    }}>
      <fieldset disabled={pending} className="grid min-w-0 gap-2">
        {children}
        <button className="w-fit cursor-pointer border border-ink bg-accent px-3 py-2 font-bold text-surface disabled:opacity-60">
          {pending ? "Saving…" : label}
        </button>
      </fieldset>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.link && <Link href={state.link.href} className="font-bold text-accent underline">{state.link.label}</Link>}
      {state.saved && !pending && <p role="status" className="text-sm font-semibold">Saved.</p>}
    </form>
  );
}
