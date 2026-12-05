"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { answerDiningPrompt } from "@/app/recommend/decision-actions";
import type { DiningAnswer, DiningPrompt } from "@shared/decision";

export function DiningFollowup({ prompt }: { prompt: DiningPrompt | null }) {
  const [pending, transition] = useTransition();
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string>();
  const busy = useRef(false);

  if (dismissed) return feedback ? <p className="mb-3 text-sm">Visit recorded. <Link className="font-bold text-accent" href={feedback}>Add optional feedback</Link></p> : null;
  if (!prompt) return null;

  function answer(choice: DiningAnswer) {
    if (!prompt || busy.current) return;
    busy.current = true;
    setError("");
    transition(async () => {
      try {
        const response = await answerDiningPrompt(prompt.id, choice);
        if (response.error) return setError(response.error);
        if (choice === "yes" && response.result?.visitId) {
          setFeedback(`/places/${encodeURIComponent(prompt.restaurantId)}?feedback=${encodeURIComponent(response.result.visitId)}`);
        }
        setDismissed(true);
      } catch {
        setError("Couldn’t update your dining plan. Try again shortly.");
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <aside className="my-4 grid gap-2 border border-outline bg-soft p-3">
      <p className="font-bold">Did you visit {prompt.restaurant.name}?</p>
      <div className="flex flex-wrap gap-2">
        {([["yes", "Yes"], ["not-yet", "Not yet"], ["changed-plans", "Changed plans"]] as const).map(([value, label]) => (
          <button key={value} disabled={pending} type="button" onClick={() => answer(value)}
            className="border border-outline bg-surface px-3 py-2 text-sm disabled:opacity-60">{label}</button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm">{error}</p>}
    </aside>
  );
}
