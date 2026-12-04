"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { correctVisit, logVisit, saveVisitFeedback, setReaction } from "@/app/saved/signal-actions";
import { LibraryForm } from "@/components/library-form";
import { experiences, reactions, revisitIntents, standouts, type PersonalSignals, type Visit } from "@shared/visit";

const labels = {
  LIKE: "Like", DISLIKE: "Dislike", LOVED_IT: "Loved it", GOOD: "Good", NOT_FOR_ME: "Not for me",
  YES: "Yes", MAYBE: "Maybe", NO: "No", FOOD: "Food", AMBIENCE: "Ambience",
  PRICE: "Price", SERVICE: "Service", PORTION_SIZE: "Portion size", LOCATION: "Location",
};
const button = "min-h-9 border border-outline px-2.5 py-1 text-sm aria-pressed:border-accent aria-pressed:bg-soft disabled:opacity-60";
const chip = "cursor-pointer border border-outline px-2.5 py-1 text-sm has-checked:border-accent has-checked:bg-soft has-focus-visible:outline";

function Feedback({ restaurantId, visit, onClose }: { restaurantId: string; visit: Visit; onClose: () => void }) {
  return (
    <div className="grid gap-2 border border-outline bg-surface p-3">
      <h4 className="font-bold">Quick feedback <span className="font-normal text-muted">(optional)</span></h4>
      <LibraryForm action={saveVisitFeedback.bind(null, restaurantId, visit.id)} label="Save feedback">
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">How was it?</legend>
          <div className="flex flex-wrap gap-1.5">
            {experiences.map(value => <label className={chip} key={value}>
              <input className="sr-only" type="radio" name="experience" value={value} defaultChecked={visit.experience === value} />{labels[value]}
            </label>)}
            <label className={chip}><input className="sr-only" type="radio" name="experience" value="" defaultChecked={!visit.experience} />Skip</label>
          </div>
        </fieldset>
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">Would you visit again?</legend>
          <div className="flex flex-wrap gap-1.5">
            {revisitIntents.map(value => <label className={chip} key={value}>
              <input className="sr-only" type="radio" name="revisit" value={value} defaultChecked={visit.revisit === value} />{labels[value]}
            </label>)}
            <label className={chip}><input className="sr-only" type="radio" name="revisit" value="" defaultChecked={!visit.revisit} />Skip</label>
          </div>
        </fieldset>
        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold">What stood out?</legend>
          <div className="flex flex-wrap gap-1.5">
            {standouts.map(value => <label className={chip} key={value}>
              <input className="sr-only" type="checkbox" name="standouts" value={value} defaultChecked={visit.standouts.includes(value)} />{labels[value]}
            </label>)}
          </div>
        </fieldset>
        <details open={Boolean(visit.feedback) || undefined}>
          <summary className="cursor-pointer text-sm font-semibold">Add a short note</summary>
          <textarea aria-label="Visit feedback" name="feedback" maxLength={240}
            className="mt-1 w-full border border-outline p-2 text-sm" defaultValue={visit.feedback ?? ""} />
        </details>
      </LibraryForm>
      <button type="button" onClick={onClose} className="w-fit text-sm font-bold text-accent">Done or skip</button>
    </div>
  );
}

export function VisitSignals({ restaurantId, signals, history = false }: {
  restaurantId: string;
  signals?: PersonalSignals;
  history?: boolean;
}) {
  const [reaction, showReaction] = useOptimistic(signals?.reaction ?? null);
  const [visits, showVisits] = useOptimistic(signals?.visits ?? []);
  const [formId, setFormId] = useState<string>();
  const [recentVisit, setRecentVisit] = useState<Visit>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const request = useRef<{ id: string; repeat: boolean } | null>(null);

  const visited = visits.length > 0;
  const feedbackVisit = visits.find(visit => visit.id === formId) ?? (recentVisit?.id === formId ? recentVisit : undefined);

  function react(next: typeof reaction) {
    setError("");
    startTransition(async () => {
      showReaction(next);
      const result = await setReaction(restaurantId, next);
      setError(result.error);
    });
  }

  function visit() {
    setError("");
    const repeat = visited;
    if (!request.current || request.current.repeat !== repeat) request.current = { id: crypto.randomUUID(), repeat };
    const id = request.current.id;
    startTransition(async () => {
      const result = await logVisit(restaurantId, id, repeat);
      setError(result.error);
      if (result.visit) {
        request.current = null;
        setRecentVisit(result.visit);
        setFormId(result.visit.id);
      }
    });
  }

  function remove(visitId: string) {
    if (!window.confirm("Remove this visit and its feedback from your history?")) return;
    setError("");
    if (formId === visitId) setFormId(undefined);
    startTransition(async () => {
      showVisits(visits.filter(visit => visit.id !== visitId));
      const result = await correctVisit(restaurantId, visitId);
      setError(result.error);
    });
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Restaurant preference">
        {reactions.map(value => <button className={button} key={value} type="button" disabled={pending}
          aria-pressed={reaction === value} onClick={() => react(reaction === value ? null : value)}>{labels[value]}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">{visited ? `Visited · ${visits.length} ${visits.length === 1 ? "visit" : "visits"}` : history ? "Have you visited this place?" : ""}</span>
        {(!visited || history) && <button type="button" className={button} onClick={visit} disabled={pending}>
          {visited ? "Log another visit" : "Mark visited"}
        </button>}
        {pending && <span role="status" className="text-sm text-muted">Updating…</span>}
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {feedbackVisit && <Feedback key={feedbackVisit.id} restaurantId={restaurantId} visit={feedbackVisit} onClose={() => setFormId(undefined)} />}
      {history && visited && (
        <details>
          <summary className="cursor-pointer text-sm font-bold text-accent">Visit history</summary>
          <ul className="grid gap-2 pt-2">
            {visits.map(entry => <li key={entry.id} className="grid gap-1 border-l border-outline pl-2 text-sm">
              <p>{entry.confirmedAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(entry.confirmedAt))
                : "Previously visited · date unknown"}{entry.experience && ` · ${labels[entry.experience]}`}</p>
              {entry.revisit && <p>Would return: {labels[entry.revisit]}</p>}
              {entry.standouts.length > 0 && <p>{entry.standouts.map(value => labels[value]).join(", ")}</p>}
              {entry.feedback && <p className="wrap-break-word">{entry.feedback}</p>}
              <div className="flex flex-wrap gap-3">
                <button type="button" className="font-bold text-accent" onClick={() => setFormId(entry.id)} disabled={pending}>Edit feedback</button>
                <button type="button" className="text-muted underline" onClick={() => remove(entry.id)} disabled={pending}>Remove visit</button>
              </div>
            </li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
