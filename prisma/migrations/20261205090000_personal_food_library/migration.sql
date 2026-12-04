ALTER TABLE "restaurants" ADD COLUMN "outlet_key" TEXT;
CREATE UNIQUE INDEX "restaurants_outlet_key_key" ON "restaurants"("outlet_key");

CREATE TYPE "VisitStatus" AS ENUM ('WANT_TO_VISIT', 'VISITED');
ALTER TABLE "saved_places"
    ADD COLUMN "is_saved" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "visit_status" "VisitStatus" NOT NULL DEFAULT 'WANT_TO_VISIT',
    ADD COLUMN "rating" INTEGER,
    ADD COLUMN "dishes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD CONSTRAINT "saved_places_rating_range" CHECK ("rating" BETWEEN 1 AND 5);

CREATE TABLE "discovery_sources" (
    "id" TEXT NOT NULL,
    "saved_place_id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "discovery_sources_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "discovery_sources_saved_place_id_fkey" FOREIGN KEY ("saved_place_id")
        REFERENCES "saved_places"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "discovery_sources_saved_place_id_url_key" ON "discovery_sources"("saved_place_id", "url");

INSERT INTO "discovery_sources" ("id", "saved_place_id", "url", "created_at")
SELECT 'legacy-' || "id", "id", "source_url", "created_at"
FROM "saved_places" WHERE "source_url" IS NOT NULL;
