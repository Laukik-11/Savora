"use server";

import { revalidatePath } from "next/cache";
import type { DiningAnswer, DiningConfirmation } from "@shared/decision";

async function request<T>(path: string, method: string, body: unknown): Promise<{ error: string; result?: T }> {
  try {
    const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    const response = await fetch(new URL(`/dining-intentions${path}`, base), {
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    return response.ok ? { error: "", result: data } : { error: data.error?.message ?? "Couldn’t update your dining plan." };
  } catch {
    return { error: "Couldn’t reach Savora. Try again shortly." };
  }
}

export async function chooseRestaurant(restaurantId: string, requestId: string) {
  return request<{ id: string }>("", "POST", { restaurantId, requestId });
}

export async function answerDiningPrompt(id: string, answer: DiningAnswer) {
  if (!/^[\da-f-]{36}$/iu.test(id)) return { error: "Invalid dining plan." };
  const response = await request<DiningConfirmation | null>(`/${id}`, "PATCH", { answer });
  if (!response.error) {
    revalidatePath("/");
    revalidatePath("/saved");
    revalidatePath("/recommend");
    if (response.result) revalidatePath(`/places/${response.result.restaurantId}`);
  }
  return response;
}
