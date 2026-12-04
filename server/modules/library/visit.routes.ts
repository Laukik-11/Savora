import { Router } from "express";
import { db } from "../../db";
import { id, reactionInput, visitFeedback, visitInput } from "./library.schema";
import { personalOutlet, recordVisit, removeVisit } from "./visit.repository";

export const visits = Router();

visits.put("/:restaurantId/reaction", async (request, response) => {
  const restaurantId = id.parse(request.params.restaurantId);
  const { reaction } = reactionInput.parse(request.body);
  if (reaction === null) {
    await db.savedPlace.updateMany({ where: { restaurantId }, data: { reaction } });
  } else {
    await db.savedPlace.upsert({
      where: { restaurantId },
      create: { restaurantId, isSaved: false, visitStatus: null, reaction },
      update: { reaction },
    });
  }
  response.status(204).end();
});

visits.post("/:restaurantId/visits", async (request, response) => {
  const restaurantId = id.parse(request.params.restaurantId);
  const { requestId, repeat } = visitInput.parse(request.body);
  const visit = await db.$transaction(async tx => recordVisit(tx, await personalOutlet(tx, restaurantId), requestId, repeat));
  response.json(visit);
});

visits.patch("/:restaurantId/visits/:visitId", async (request, response) => {
  const restaurantId = id.parse(request.params.restaurantId);
  const visitId = id.parse(request.params.visitId);
  const feedback = visitFeedback.parse(request.body);
  response.json(await db.visit.update({
    where: { id: visitId, savedPlace: { restaurantId }, voidedAt: null },
    data: { ...feedback, ...(feedback.feedback === "" && { feedback: null }) },
  }));
});

visits.delete("/:restaurantId/visits/:visitId", async (request, response) => {
  await removeVisit(id.parse(request.params.restaurantId), id.parse(request.params.visitId));
  response.status(204).end();
});
