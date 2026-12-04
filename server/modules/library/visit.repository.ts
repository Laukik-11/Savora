import { db } from "../../db";
import { ApiError } from "../../middleware/api-error";
import type { Prisma, SavedPlace } from "../../generated/prisma/client";

export async function personalOutlet(tx: Prisma.TransactionClient, restaurantId: string) {
  return tx.savedPlace.upsert({
    where: { restaurantId },
    create: { restaurantId, isSaved: false, visitStatus: null },
    // Updating the row acquires a lock for concurrent visits to this outlet.
    update: { restaurantId },
  });
}

export async function recordVisit(tx: Prisma.TransactionClient, place: SavedPlace, requestId: string, repeat: boolean) {
  const prior = await tx.visit.findUnique({ where: { requestId } });
  if (prior) {
    if (prior.savedPlaceId !== place.id) throw new ApiError(409, "This visit request belongs to a different place.");
    if (prior.voidedAt) throw new ApiError(409, "That visit was removed. Start a new confirmation to log a visit.");
    return prior;
  }
  if (!repeat) {
    const existing = await tx.visit.findFirst({
      where: { savedPlaceId: place.id, voidedAt: null }, orderBy: [{ confirmedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }],
    });
    if (existing) return existing;
  }
  const visit = await tx.visit.create({ data: { savedPlaceId: place.id, requestId } });
  if (place.visitStatus !== "VISITED") {
    await tx.savedPlace.update({ where: { id: place.id }, data: { visitStatus: "VISITED" } });
  }
  return visit;
}

export async function removeVisit(restaurantId: string, visitId: string) {
  await db.$transaction(async tx => {
    // Lock the place before changing its history or summary status.
    const place = await tx.savedPlace.update({
      where: { restaurantId }, data: { restaurantId },
    });
    await tx.visit.updateMany({ where: { id: visitId, savedPlaceId: place.id, voidedAt: null }, data: { voidedAt: new Date() } });
    if (!await tx.visit.count({ where: { savedPlaceId: place.id, voidedAt: null } })) {
      await tx.savedPlace.update({ where: { id: place.id }, data: {
        visitStatus: place.isSaved ? "WANT_TO_VISIT" : null,
      } });
    }
  });
}
