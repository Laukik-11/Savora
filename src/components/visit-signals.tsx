"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { correctVisit, logVisit, saveVisitFeedback, setReaction } from "@/app/saved/signal-actions";
import { LibraryForm } from "@/components/library-form";
import { experiences, reactions, revisitIntents, standouts, type PersonalSignals, type Visit } from "@shared/visit";
import { experienceLabels, revisitLabels, standoutLabels } from "@/lib/visit-labels";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { FoodArt } from "@/components/food-art";

const labels = {
  ...experienceLabels, ...revisitLabels, ...standoutLabels, LIKE: "Like", DISLIKE: "Dislike",
};
const button = "button";
const chip = "chip-link cursor-pointer has-checked:border-ink has-checked:bg-highlight has-focus-visible:outline";

function Feedback({ restaurantId, visit, onClose }: { restaurantId: string; visit: Visit; onClose: () => void }) {
  return (
    <div className="panel grid gap-3 p-4">
      <div className="flex items-center justify-between gap-2 rounded-xl bg-soft px-3">
        <h4 className="font-bold">Quick feedback <span className="font-normal text-muted">(optional)</span></h4>
        <FoodArt art="visit" className="w-19" />
      </div>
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
            className="field mt-1" defaultValue={visit.feedback ?? ""} />
        </details>
      </LibraryForm>
      <button type="button" onClick={onClose} className="w-fit text-sm font-bold text-accent">Done or skip</button>
    </div>
  );
}

export function VisitSignals({ restaurantId, signals, history = false, feedbackId }: {
  restaurantId: string;
  signals?: PersonalSignals;
  history?: boolean;
  feedbackId?: string;
}) {
  const [reaction, showReaction] = useOptimistic(signals?.reaction ?? null);
  const [visits, showVisits] = useOptimistic(signals?.visits ?? []);
  const [formId, setFormId] = useState(feedbackId);
  const [recentVisit, setRecentVisit] = useState<Visit>();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const request = useRef<{ id: string; repeat: boolean } | null>(null);
  const busy = useRef(false);

  const visited = visits.length > 0;
  const feedbackVisit = visits.find(visit => visit.id === formId) ?? (recentVisit?.id === formId ? recentVisit : undefined);

  function mutate(operation: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    startTransition(async () => {
      try {
        await operation();
      } catch {
        setError("Couldn’t update this place. Try again shortly.");
      } finally {
        busy.current = false;
      }
    });
  }

  function react(next: typeof reaction) {
    mutate(async () => {
      showReaction(next);
      const result = await setReaction(restaurantId, next);
      setError(result.error);
    });
  }

  function visit() {
    mutate(async () => {
      const repeat = visited;
      if (!request.current || request.current.repeat !== repeat) request.current = { id: crypto.randomUUID(), repeat };
      const id = request.current.id;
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
    if (busy.current || !window.confirm("Remove this visit and its feedback from your history?")) return;
    mutate(async () => {
      showVisits(visits.filter(visit => visit.id !== visitId));
      const result = await correctVisit(restaurantId, visitId);
      setError(result.error);
      if (!result.error) {
        if (formId === visitId) setFormId(undefined);
        if (recentVisit?.id === visitId) setRecentVisit(undefined);
      }
    });
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Restaurant preference">
        {reactions.map(value => <button className={button} key={value} type="button" disabled={pending}
          aria-pressed={reaction === value} onClick={() => react(reaction === value ? null : value)}>
          {value === "LIKE" ? <ThumbsUp size={16} aria-hidden="true" /> : <ThumbsDown size={16} aria-hidden="true" />}{labels[value]}
        </button>)}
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
