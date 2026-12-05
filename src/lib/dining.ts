import "server-only";
import type { DiningPrompt } from "@shared/decision";

export async function getDiningPrompt(): Promise<DiningPrompt | null> {
  try {
    const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    const response = await fetch(new URL("/dining-intentions/prompt", base), {
      cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
