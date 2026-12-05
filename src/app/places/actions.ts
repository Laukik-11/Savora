"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { RestaurantInput } from "@shared/restaurant";

export async function writeRestaurant(_previous: unknown, form: FormData) {
  const id = String(form.get("id") ?? "");
  if (id && !/^[\w-]{1,120}$/u.test(id)) return { error: "Invalid restaurant." };
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const coordinate = (name: string) => value(name) === "" ? null : Number(value(name));
  const providerPlaceId = value("providerPlaceId");
  const planId = value("planId") || undefined;
  const body: RestaurantInput = {
    name: value("name"), type: value("type"), description: value("description"),
    address: value("address"), locality: value("locality"), city: value("city"),
    website: value("website") || null,
    cuisines: value("cuisines").split(",").map(item => item.trim()).filter(Boolean),
    latitude: coordinate("latitude"), longitude: coordinate("longitude"),
  };
  if ([body.latitude, body.longitude].some(number => number !== null && !Number.isFinite(number))) {
    return { error: "Enter valid coordinates or leave both blank." };
  }

  let savedId: string;
  try {
    const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    const response = await fetch(new URL(id ? `/restaurants/${id}` : providerPlaceId ? "/external-places/import" : "/restaurants", base), {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(providerPlaceId ? {
        providerPlaceId, restaurant: body, save: form.has("save"), playlistId: value("playlistId") || undefined, planId,
      } : body),
      signal: AbortSignal.timeout(5000),
    });
    const data = await response.json();
    if (!response.ok) {
      const message = data.error?.details?.[0]?.message ?? data.error?.message;
      return {
        error: typeof message === "string" ? message : "Could not save this place.",
        link: typeof data.error?.duplicateId === "string"
          ? { href: `/places/${encodeURIComponent(data.error.duplicateId)}`, label: "Open the existing outlet" } : undefined,
      };
    }
    if (typeof data.id !== "string") return { error: "The API did not return an outlet ID." };
    savedId = data.id;
  } catch {
    return { error: "The restaurant service is unavailable. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/saved");
  revalidatePath("/recommend");
  revalidatePath("/explore");
  revalidatePath("/search");
  revalidatePath(`/places/${savedId}`);
  redirect(`/places/${encodeURIComponent(savedId)}${planId && providerPlaceId ? "?planned=1" : ""}`);
}

export async function searchExternalPlaces(input: import("@shared/external-place").ExternalSearch) {
  try {
    const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    const response = await fetch(new URL("/external-places/search", base), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input), cache: "no-store", signal: AbortSignal.timeout(8500),
    });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data)) {
      return { error: data.error?.message || "External search is unavailable.", places: [] };
    }
    return { error: "", places: data as import("@shared/external-place").ExternalPlace[] };
  } catch {
    return { error: "External search is unavailable. You can still add a place manually.", places: [] };
  }
}

export async function enrichFromExternal(_previous: unknown, form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!/^[\w-]{1,120}$/u.test(id)) return { error: "Invalid restaurant." };
  try {
    const base = process.env.API_BASE_URL ?? "http://127.0.0.1:4000";
    const response = await fetch(new URL(`/external-places/enrich/${id}`, base), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerPlaceId: form.get("providerPlaceId") }), signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      const result = await response.json();
      return { error: result.error?.message || "Could not enrich this restaurant." };
    }
  } catch {
    return { error: "The restaurant service is unavailable." };
  }
  revalidatePath("/");
  revalidatePath("/saved");
  revalidatePath("/explore");
  revalidatePath("/search");
  revalidatePath(`/places/${id}`);
  redirect(`/places/${id}`);
}
