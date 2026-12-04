import express from "express";
import { db } from "./db";
import { Prisma } from "./generated/prisma/client";

export const library = express.Router();
library.use(express.json({ limit: "12kb" }));

function field(value: unknown, maxLength: number) {
  return typeof value === "string" && value.trim().length <= maxLength ? value.trim() : undefined;
}

function sourceLink(value: string) {
  try {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}

library.get("/", async (_request, response) => {
  const [places, playlists] = await db.$transaction([
    db.savedPlace.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: { restaurant: { select: { name: true, locality: true, latitude: true, longitude: true } } },
    }),
    db.playlist.findMany({ orderBy: { name: "asc" }, include: { entries: true } }),
  ]);
  response.set("Cache-Control", "no-store").json({ places, playlists });
});

library.post("/places", async (request, response) => {
  const body = request.body ?? {};
  const restaurantId = field(body.restaurantId ?? "", 120);
  const name = field(body.name ?? "", 120);
  const note = field(body.note ?? "", 500);
  const source = field(body.sourceUrl ?? "", 2048);
  if (restaurantId === undefined || name === undefined || note === undefined || source === undefined ||
      (!restaurantId && !source) || (restaurantId && source)) {
    response.status(400).json({ error: "Provide a restaurant or a link and keep the note under 500 characters." });
    return;
  }

  const sourceUrl = source ? sourceLink(source) : undefined;
  if (source && !sourceUrl) {
    response.status(400).json({ error: "Enter a valid HTTP or HTTPS link." });
    return;
  }

  const place = await db.savedPlace.upsert({
    where: restaurantId ? { restaurantId } : { sourceUrl },
    create: { restaurantId: restaurantId || null, sourceUrl, name: name || null, note: note || null },
    update: {
      ...(restaurantId ? { restaurantId } : { sourceUrl }),
      ...(body.note != null && { note: note || null }),
      ...(sourceUrl && name && { name }),
    },
  });
  response.json({ id: place.id });
});

library.post("/playlists", async (request, response) => {
  const name = field(request.body?.name, 100);
  if (!name) {
    response.status(400).json({ error: "Enter a playlist name up to 100 characters." });
    return;
  }

  const playlist = await db.playlist.upsert({ where: { name }, create: { name }, update: { name } });
  response.json({ id: playlist.id });
});

library.put("/playlists/:playlistId/places/:savedPlaceId", async (request, response) => {
  const { playlistId, savedPlaceId } = request.params;
  const note = field(request.body?.note ?? "", 500);
  if (note === undefined) {
    response.status(400).json({ error: "Keep the playlist note under 500 characters." });
    return;
  }

  await db.playlistEntry.upsert({
    where: { playlistId_savedPlaceId: { playlistId, savedPlaceId } },
    create: { playlistId, savedPlaceId, note: note || null },
    update: { note: note || null },
  });
  response.status(204).end();
});

const libraryError: express.ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2003", "P2025"].includes(error.code)) {
    response.status(404).json({ error: "That restaurant, save, or playlist no longer exists." });
    return;
  }
  if (error?.status === 400 || error?.status === 413) {
    response.status(error.status).json({ error: "Invalid library request." });
    return;
  }
  console.error("Library request failed:", error instanceof Error ? error.name : "Unknown error");
  response.status(503).json({ error: "Saved places are temporarily unavailable." });
};

library.use(libraryError);
