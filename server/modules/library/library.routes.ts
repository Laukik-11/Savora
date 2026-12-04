import express from "express";
import { db } from "../../db";
import { ApiError } from "../../middleware/api-error";
import { visits } from "./visit.routes";
import { recordVisit } from "./visit.repository";
import { randomUUID } from "node:crypto";
import { changeSource, savePlace } from "./library.repository";
import { id, membershipInput, personalInput, playlistInput, saveInput, sourceInput } from "./library.schema";

export const library = express.Router();
library.use(express.json({ limit: "12kb" }));
library.use((_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

library.use("/restaurants", visits);

library.get("/", async (_request, response) => {
  const [places, playlists] = await db.$transaction([
    db.savedPlace.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      include: {
        restaurant: { select: {
          name: true, locality: true, latitude: true, longitude: true,
          sources: { where: { provider: "geoapify" }, select: { provider: true } },
        } },
        sources: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
        visits: { where: { voidedAt: null }, orderBy: [{ confirmedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }] },
      },
    }),
    db.playlist.findMany({ orderBy: { name: "asc" }, include: { entries: true } }),
  ]);
  response.json({ places, playlists });
});

library.post("/places", async (request, response) => {
  response.json({ id: await savePlace(saveInput.parse(request.body)) });
});

library.patch("/places/:id", async (request, response) => {
  const placeId = id.parse(request.params.id);
  const input = personalInput.parse(request.body);
  const data = { ...input, ...(input.dishes && { dishes: [...new Set(input.dishes)] }) };
  if (input.restaurantId) {
    if (input.visitStatus !== undefined) throw new ApiError(400, "Link the restaurant before changing its visit status.");
    const { count } = await db.savedPlace.updateMany({
      where: { id: placeId, OR: [{ restaurantId: null }, { restaurantId: input.restaurantId }] },
      data,
    });
    if (count === 0) throw new ApiError(409, "This save is already linked to another restaurant or no longer exists.");
    response.status(204).end();
    return;
  }
  await db.$transaction(async tx => {
    const place = await tx.savedPlace.update({ where: { id: placeId }, data });
    if (input.isSaved && place.visitStatus === null) {
      await tx.savedPlace.update({ where: { id: place.id }, data: { visitStatus: "WANT_TO_VISIT" } });
    }
    if (input.visitStatus === "VISITED") {
      await recordVisit(tx, place, randomUUID(), false);
    }
    if (input.visitStatus === "WANT_TO_VISIT" && await tx.visit.count({ where: { savedPlaceId: placeId, voidedAt: null } })) {
      throw new ApiError(409, "Remove the recorded visits before changing this place to Want to visit.");
    }
  });
  response.status(204).end();
});

library.post("/places/:id/sources", async (request, response) => {
  const savedPlaceId = id.parse(request.params.id);
  const { url, note } = sourceInput.parse(request.body);
  const source = await db.discoverySource.upsert({
    where: { savedPlaceId_url: { savedPlaceId, url } },
    create: { savedPlaceId, url, note: note || null },
    update: { url, ...(note != null && { note: note || null }) },
  });
  response.json({ id: source.id });
});

library.patch("/places/:id/sources/:sourceId", async (request, response) => {
  await changeSource(id.parse(request.params.id), id.parse(request.params.sourceId), sourceInput.parse(request.body));
  response.status(204).end();
});

library.delete("/places/:id/sources/:sourceId", async (request, response) => {
  await changeSource(id.parse(request.params.id), id.parse(request.params.sourceId));
  response.status(204).end();
});

library.post("/playlists", async (request, response) => {
  const { name } = playlistInput.parse(request.body);
  const playlist = await db.playlist.upsert({ where: { name }, create: { name }, update: { name } });
  response.json({ id: playlist.id });
});

library.patch("/playlists/:id", async (request, response) => {
  await db.playlist.update({ where: { id: id.parse(request.params.id) }, data: playlistInput.parse(request.body) });
  response.status(204).end();
});

library.delete("/playlists/:id", async (request, response) => {
  await db.playlist.delete({ where: { id: id.parse(request.params.id) } });
  response.status(204).end();
});

library.put("/playlists/:playlistId/places/:savedPlaceId", async (request, response) => {
  const playlistId = id.parse(request.params.playlistId);
  const savedPlaceId = id.parse(request.params.savedPlaceId);
  const { note } = membershipInput.parse(request.body ?? {});
  await db.playlistEntry.upsert({
    where: { playlistId_savedPlaceId: { playlistId, savedPlaceId } },
    create: { playlistId, savedPlaceId, note: note || null },
    update: { note: note || null },
  });
  response.status(204).end();
});

library.delete("/playlists/:playlistId/places/:savedPlaceId", async (request, response) => {
  await db.playlistEntry.deleteMany({ where: {
    playlistId: id.parse(request.params.playlistId),
    savedPlaceId: id.parse(request.params.savedPlaceId),
  } });
  response.status(204).end();
});
