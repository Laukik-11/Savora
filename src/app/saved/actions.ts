"use server";

import { revalidatePath } from "next/cache";
import { libraryRequest } from "@/lib/library";

async function writeLibrary(path: string, body: Record<string, FormDataEntryValue | null>, method = "POST") {
  try {
    const response = await libraryRequest(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const result = await response.json();
      return { error: typeof result.error === "string" ? result.error : "Could not save your changes." };
    }
  } catch {
    return { error: "Saved places are temporarily unavailable. Try again shortly." };
  }
  revalidatePath("/saved");
  revalidatePath("/");
  return { error: "", saved: true };
}

export async function savePlace(_previous: unknown, form: FormData) {
  return writeLibrary("/places", {
    restaurantId: form.get("restaurantId"),
    name: form.get("name"),
    sourceUrl: form.get("sourceUrl"),
    note: form.get("note"),
  });
}

export async function createPlaylist(_previous: unknown, form: FormData) {
  return writeLibrary("/playlists", { name: form.get("name") });
}

export async function addPlaylistPlace(_previous: unknown, form: FormData) {
  const playlistId = form.get("playlistId");
  const savedPlaceId = form.get("savedPlaceId");
  if (typeof playlistId !== "string" || typeof savedPlaceId !== "string" || !playlistId || !savedPlaceId) {
    return { error: "Choose a playlist and a saved place." };
  }
  return writeLibrary(
    `/playlists/${encodeURIComponent(playlistId)}/places/${encodeURIComponent(savedPlaceId)}`,
    { note: form.get("note") },
    "PUT",
  );
}
