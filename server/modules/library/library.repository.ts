import type { z } from "zod";
import { db } from "../../db";
import { ApiError } from "../../middleware/api-error";
import type { Prisma } from "../../generated/prisma/client";
import type { saveInput, sourceInput } from "./library.schema";

export async function savePlace(input: z.infer<typeof saveInput>) {
  const { restaurantId, sourceUrl, name, note } = input;
  return db.$transaction(async tx => {
    const identity = restaurantId ? { restaurantId } : { sourceUrl: sourceUrl! };
    const place = await tx.savedPlace.upsert({
      where: identity,
      create: { ...identity, name: name || null, note: note || null },
      update: { ...identity, isSaved: true, ...(note != null && { note: note || null }), ...(name && { name }) },
    });
    if (place.visitStatus === null) {
      await tx.savedPlace.update({ where: { id: place.id }, data: { visitStatus: "WANT_TO_VISIT" } });
    }
    if (sourceUrl) {
      await tx.discoverySource.upsert({
        where: { savedPlaceId_url: { savedPlaceId: place.id, url: sourceUrl } },
        create: { savedPlaceId: place.id, url: sourceUrl },
        update: { url: sourceUrl },
      });
    }
    return place.id;
  });
}

async function lockPlace(tx: Prisma.TransactionClient, savedPlaceId: string) {
  // Keep edits to the legacy primary link and its new source row in sync.
  await tx.$queryRaw`SELECT "id" FROM "saved_places" WHERE "id" = ${savedPlaceId} FOR UPDATE`;
  return tx.savedPlace.findUniqueOrThrow({ where: { id: savedPlaceId } });
}

export async function changeSource(savedPlaceId: string, sourceId: string, input?: z.infer<typeof sourceInput>) {
  await db.$transaction(async tx => {
    const place = await lockPlace(tx, savedPlaceId);
    const source = await tx.discoverySource.findUniqueOrThrow({ where: { id: sourceId, savedPlaceId } });

    if (input) {
      await tx.discoverySource.update({ where: { id: source.id }, data: { url: input.url, note: input.note || null } });
    } else {
      await tx.discoverySource.delete({ where: { id: source.id } });
    }

    if (place.sourceUrl === source.url) {
      const replacement = input?.url ?? (await tx.discoverySource.findFirst({
        where: { savedPlaceId }, orderBy: { id: "asc" }, select: { url: true },
      }))?.url;
      if (!replacement && !place.restaurantId) {
        throw new ApiError(409, "Link this save to a restaurant or add another source before removing its last link.");
      }
      await tx.savedPlace.update({ where: { id: savedPlaceId }, data: { sourceUrl: replacement ?? null } });
    }
  });
}
