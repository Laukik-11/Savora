import type { Prisma } from "../../generated/prisma/client";
import { ApiError } from "../../middleware/api-error";

export const hour = 60 * 60_000;

export async function planDining(tx: Pick<Prisma.TransactionClient, "diningIntention">, restaurantId: string, requestId: string) {
  const now = Date.now();
  const result = await tx.diningIntention.upsert({
    where: { id: requestId },
    update: {},
    create: { id: requestId, restaurantId, promptAfter: new Date(now + 2 * hour), expiresAt: new Date(now + 48 * hour) },
  });
  if (result.restaurantId !== restaurantId) throw new ApiError(409, "This dining request belongs to another outlet.");
  return { id: result.id };
}
