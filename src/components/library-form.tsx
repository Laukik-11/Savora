"use client";

import { useActionState, type ReactNode } from "react";

type Result = { error: string; saved?: boolean };

export function LibraryForm({ action, label, children }: {
  action: (previous: Result, form: FormData) => Promise<Result>;
  label: string;
  children: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, { error: "" });

  return (
    <form action={submit} className="grid gap-2">
      <fieldset disabled={pending} className="grid min-w-0 gap-2">
        {children}
        <button className="w-fit cursor-pointer border border-ink bg-accent px-3 py-2 font-bold text-surface disabled:opacity-60">
          {pending ? "Saving…" : label}
        </button>
      </fieldset>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.saved && !pending && <p role="status" className="text-sm font-semibold">Saved.</p>}
    </form>
  );
}
