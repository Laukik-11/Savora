ALTER TABLE "restaurants" ADD COLUMN "is_illustrative" BOOLEAN NOT NULL DEFAULT false;

UPDATE "restaurants" SET "is_illustrative" = true
WHERE "id" IN ('meghana-koramangala', 'meghana-indiranagar', 'little-leaf-jayanagar', 'tamarind-table-malleswaram');

CREATE TYPE "DiningStatus" AS ENUM ('PENDING', 'VISITED', 'CHANGED_PLANS', 'EXPIRED');
CREATE TABLE "dining_intentions" (
    "id" TEXT NOT NULL,
    "restaurant_id" TEXT NOT NULL REFERENCES "restaurants"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "prompt_after" TIMESTAMP(3) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "status" "DiningStatus" NOT NULL DEFAULT 'PENDING',
    "visit_id" TEXT REFERENCES "visits"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "dining_intentions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "dining_intentions_status_prompt_after_idx" ON "dining_intentions" ("status", "prompt_after");
CREATE UNIQUE INDEX "dining_intentions_visit_id_key" ON "dining_intentions" ("visit_id");
