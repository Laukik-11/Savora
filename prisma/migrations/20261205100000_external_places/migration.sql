ALTER TABLE "restaurants" ADD COLUMN "website" TEXT;

CREATE TABLE "external_restaurant_sources" (
    "restaurant_id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_place_id" TEXT NOT NULL,
    "imported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "external_restaurant_sources_pkey" PRIMARY KEY ("restaurant_id", "provider"),
    CONSTRAINT "external_restaurant_sources_restaurant_id_fkey" FOREIGN KEY ("restaurant_id")
        REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "external_restaurant_sources_provider_provider_place_id_key"
ON "external_restaurant_sources"("provider", "provider_place_id");
