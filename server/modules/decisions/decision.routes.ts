import { Router, json } from "express";
import { z } from "zod";
import { db } from "../../db";
import { ApiError } from "../../middleware/api-error";
import { personalOutlet, recordVisit } from "../library/visit.repository";
import { restaurantId } from "../restaurants/restaurant.schema";
import { hour, planDining } from "./decision.repository";

export const decisions = Router();
decisions.use(json({ limit: "4kb" }));

const choice = z.strictObject({ requestId: z.uuid(), restaurantId });
const answer = z.strictObject({ answer: z.enum(["yes", "not-yet", "changed-plans"]) });

decisions.post("/", async (request, response) => {
  const input = choice.parse(request.body);
  const outlet = await db.restaurant.findUniqueOrThrow({ where: { id: input.restaurantId }, select: { isIllustrative: true } });
  if (outlet.isIllustrative) throw new ApiError(400, "Choose a real restaurant for your plan.");
  response.json(await planDining(db, input.restaurantId, input.requestId));
});

decisions.get("/prompt", async (_request, response) => {
  const now = new Date();
  const prompt = await db.diningIntention.findFirst({
    where: { status: "PENDING", expiresAt: { gt: now }, promptAfter: { lte: now } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, restaurantId: true, restaurant: { select: { name: true, locality: true } } },
  });
  response.set("Cache-Control", "no-store").json(prompt);
});

decisions.patch("/:id", async (request, response) => {
  const id = z.uuid().parse(request.params.id);
  const { answer: decision } = answer.parse(request.body);
  const result = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "dining_intentions" WHERE "id" = ${id} FOR UPDATE`;
    const intention = await tx.diningIntention.findUniqueOrThrow({ where: { id } });
    if (intention.status === "VISITED" && decision === "yes") {
      return { restaurantId: intention.restaurantId, visitId: intention.visitId };
    }
    if (intention.status !== "PENDING") return null;
    const now = Date.now();
    if (intention.expiresAt.getTime() <= now) {
      await tx.diningIntention.update({ where: { id }, data: { status: "EXPIRED" } });
      return null;
    }
    if (decision === "not-yet") {
      await tx.diningIntention.update({ where: { id }, data: { promptAfter: new Date(now + 12 * hour) } });
      return null;
    }
    if (decision === "changed-plans") {
      await tx.diningIntention.update({ where: { id }, data: { status: "CHANGED_PLANS" } });
      return null;
    }
    const place = await personalOutlet(tx, intention.restaurantId);
    const visit = await recordVisit(tx, place, `dining-${id}`, true);
    await tx.diningIntention.update({ where: { id }, data: { status: "VISITED", visitId: visit.id } });
    return { restaurantId: intention.restaurantId, visitId: visit.id };
  });
  response.json(result);
});
