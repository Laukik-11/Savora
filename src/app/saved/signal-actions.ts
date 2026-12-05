"use server";

import { revalidatePath } from "next/cache";
import { libraryRequest } from "@/lib/library";
import type { Reaction, Visit } from "@shared/visit";

type Result = { error: string; visit?: Visit };

async function update(restaurantId: string, path: string, method: string, body?: unknown): Promise<Result> {
  if (!/^[\w-]{1,120}$/u.test(restaurantId)) return { error: "Invalid restaurant." };
  try {
    const response = await libraryRequest(`/restaurants/${restaurantId}${path}`, {
      method, headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const data = await response.json();
      return { error: data.error?.message || "Couldn’t save your changes." };
    }
    const visit = response.status === 204 ? undefined : await response.json();
    revalidatePath("/");
    revalidatePath("/saved");
    revalidatePath("/recommend");
    revalidatePath("/search");
    revalidatePath("/explore");
    revalidatePath(`/places/${restaurantId}`);
    return { error: "", visit };
  } catch {
    return { error: "Couldn’t reach your personal library. Try again." };
  }
}

export async function setReaction(restaurantId: string, reaction: Reaction | null) {
  return update(restaurantId, "/reaction", "PUT", { reaction });
}

export async function logVisit(restaurantId: string, requestId: string, repeat: boolean) {
  return update(restaurantId, "/visits", "POST", { requestId, repeat });
}

export async function correctVisit(restaurantId: string, visitId: string) {
  if (!/^[\w-]{1,160}$/u.test(visitId)) return { error: "Invalid visit." };
  return update(restaurantId, `/visits/${visitId}`, "DELETE");
}

export async function saveVisitFeedback(restaurantId: string, visitId: string, _previous: unknown, form: FormData) {
  if (!/^[\w-]{1,160}$/u.test(visitId)) return { error: "Invalid visit." };
  const result = await update(restaurantId, `/visits/${visitId}`, "PATCH", {
    experience: form.get("experience") || null,
    revisit: form.get("revisit") || null,
    standouts: form.getAll("standouts"),
    feedback: form.get("feedback") || null,
  });
  return { error: result.error, saved: !result.error };
}
