CREATE TYPE "Reaction" AS ENUM ('LIKE', 'DISLIKE');
CREATE TYPE "Experience" AS ENUM ('LOVED_IT', 'GOOD', 'NOT_FOR_ME');
CREATE TYPE "RevisitIntent" AS ENUM ('YES', 'MAYBE', 'NO');
CREATE TYPE "Standout" AS ENUM ('FOOD', 'AMBIENCE', 'PRICE', 'SERVICE', 'PORTION_SIZE', 'LOCATION');

ALTER TABLE "saved_places"
    ADD COLUMN "reaction" "Reaction",
    ALTER COLUMN "visit_status" DROP NOT NULL;

CREATE TABLE "visits" (
    "id" TEXT NOT NULL,
    "saved_place_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "confirmed_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "voided_at" TIMESTAMP(3),
    "experience" "Experience",
    "revisit" "RevisitIntent",
    "standouts" "Standout"[] DEFAULT ARRAY[]::"Standout"[],
    "feedback" TEXT,
    CONSTRAINT "visits_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "visits_saved_place_id_fkey" FOREIGN KEY ("saved_place_id")
        REFERENCES "saved_places" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "visits_request_id_key" ON "visits" ("request_id");
CREATE INDEX "visits_saved_place_id_confirmed_at_idx" ON "visits" ("saved_place_id", "confirmed_at");

INSERT INTO "visits" ("id", "saved_place_id", "request_id", "confirmed_at")
SELECT 'legacy-' || "id", "id", 'legacy-' || "id", NULL
FROM "saved_places" WHERE "visit_status" = 'VISITED';
