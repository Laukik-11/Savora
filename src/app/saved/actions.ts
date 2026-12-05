"use server";

import { revalidatePath } from "next/cache";
import { libraryRequest } from "@/lib/library";

async function writeLibrary(path: string, body: Record<string, unknown> | undefined, method = "POST") {
  try {
    const response = await libraryRequest(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const result = await response.json();
      return { error: result.error?.details?.[0]?.message ?? result.error?.message ?? "Could not save your changes." };
    }
  } catch {
    return { error: "Saved places are temporarily unavailable. Try again shortly." };
  }
  revalidatePath("/saved");
  revalidatePath("/recommend");
  revalidatePath("/search");
  revalidatePath("/explore");
  revalidatePath("/");
  revalidatePath("/places/[id]", "page");
  return { error: "", saved: true };
}

export async function savePlace(_previous: unknown, form: FormData) {
  return writeLibrary("/places", {
    restaurantId: form.get("restaurantId"),
    name: form.get("name"),
    sourceUrl: form.get("sourceUrl") || null,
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

export async function manageLibrary(_previous: unknown, form: FormData) {
  const operation = form.get("operation");
  const id = String(form.get("id") ?? "");
  const childId = String(form.get("childId") ?? "");
  if (!/^[\w-]{1,160}$/u.test(id) || (childId && !/^[\w-]{1,160}$/u.test(childId))) {
    return { error: "Invalid library entry." };
  }
  const place = `/places/${id}`;
  const playlist = `/playlists/${id}`;
  switch (operation) {
    case "edit-place":
      return writeLibrary(place, {
        note: form.get("note"),
        ...(form.has("visitStatus") && { visitStatus: form.get("visitStatus") }),
        rating: form.get("rating") ? Number(form.get("rating")) : null,
        dishes: String(form.get("dishes") ?? "").split(",").map(dish => dish.trim()).filter(Boolean),
        ...(form.get("name") != null && { name: form.get("name") }),
      }, "PATCH");
    case "archive-place":
    case "restore-place":
      return writeLibrary(place, { isSaved: operation === "restore-place" }, "PATCH");
    case "link-place":
      return writeLibrary(place, { restaurantId: form.get("restaurantId") }, "PATCH");
    case "add-source":
      return writeLibrary(`${place}/sources`, { url: form.get("url"), note: form.get("note") });
    case "edit-source":
      return writeLibrary(`${place}/sources/${childId}`, { url: form.get("url"), note: form.get("note") }, "PATCH");
    case "remove-source":
      return writeLibrary(`${place}/sources/${childId}`, undefined, "DELETE");
    case "rename-playlist":
      return writeLibrary(playlist, { name: form.get("name") }, "PATCH");
    case "delete-playlist":
      return writeLibrary(playlist, undefined, "DELETE");
    case "remove-membership":
      return writeLibrary(`${playlist}/places/${childId}`, undefined, "DELETE");
    default:
      return { error: "Unknown library operation." };
  }
}
