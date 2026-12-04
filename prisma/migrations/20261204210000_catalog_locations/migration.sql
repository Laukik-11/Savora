ALTER TABLE "restaurants"
    ADD COLUMN "latitude" DOUBLE PRECISION,
    ADD COLUMN "longitude" DOUBLE PRECISION,
    ADD COLUMN "listing_url" TEXT;

ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_coordinate_pair"
    CHECK (
        ("latitude" IS NULL AND "longitude" IS NULL)
        OR ("latitude" IS NOT NULL AND "longitude" IS NOT NULL
            AND "latitude" BETWEEN -90 AND 90
            AND "longitude" BETWEEN -180 AND 180)
    );
