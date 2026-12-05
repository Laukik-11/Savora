"use client";

import { Bookmark } from "lucide-react";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { manageLibrary, savePlace } from "@/app/saved/actions";

export function BookmarkButton({ restaurantId, name, placeId, bookmarked }: {
  restaurantId: string; name: string; placeId?: string; bookmarked: boolean;
}) {
  const [saved, showSaved] = useOptimistic(bookmarked);
  const [pending, transition] = useTransition();
  const [error, setError] = useState("");
  const busy = useRef(false);
  const label = saved ? `Remove ${name} from saved places` : `Bookmark ${name}`;

  function toggle() {
    if (busy.current) return;
    busy.current = true;
    setError("");
    transition(async () => {
      const form = new FormData();
      showSaved(!saved);
      try {
        if (placeId) {
          form.set("id", placeId);
          form.set("operation", saved ? "archive-place" : "restore-place");
          setError((await manageLibrary(null, form)).error);
        } else {
          form.set("restaurantId", restaurantId);
          setError((await savePlace(null, form)).error);
        }
      } catch {
        setError("Couldn’t update your bookmark. Try again.");
      } finally {
        busy.current = false;
      }
    });
  }

  return <>
    <button type="button" className="icon-button" disabled={pending} aria-label={label} title={label}
      aria-pressed={saved} onClick={toggle}>
      <Bookmark size={19} strokeWidth={1.75} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
    {error && <p role="alert" className="absolute top-full right-0 z-10 mt-1 w-52 rounded-xl border border-outline bg-surface p-2.5 text-sm text-accent shadow-panel">{error}</p>}
  </>;
}
