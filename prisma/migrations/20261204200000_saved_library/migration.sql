CREATE TABLE "saved_places" (
    "id" TEXT NOT NULL,
    "restaurant_id" TEXT,
    "name" TEXT,
    "source_url" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_places_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saved_places_has_place_or_link" CHECK ("restaurant_id" IS NOT NULL OR "source_url" IS NOT NULL)
);

CREATE TABLE "playlists" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "playlists_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "playlist_entries" (
    "playlist_id" TEXT NOT NULL,
    "saved_place_id" TEXT NOT NULL,
    "note" TEXT,
    CONSTRAINT "playlist_entries_pkey" PRIMARY KEY ("playlist_id", "saved_place_id")
);

CREATE UNIQUE INDEX "saved_places_restaurant_id_key" ON "saved_places"("restaurant_id");
CREATE UNIQUE INDEX "saved_places_source_url_key" ON "saved_places"("source_url");
CREATE UNIQUE INDEX "playlists_name_key" ON "playlists"("name");
CREATE INDEX "playlist_entries_saved_place_id_idx" ON "playlist_entries"("saved_place_id");

ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_restaurant_id_fkey"
    FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "playlist_entries" ADD CONSTRAINT "playlist_entries_playlist_id_fkey"
    FOREIGN KEY ("playlist_id") REFERENCES "playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "playlist_entries" ADD CONSTRAINT "playlist_entries_saved_place_id_fkey"
    FOREIGN KEY ("saved_place_id") REFERENCES "saved_places"("id") ON DELETE CASCADE ON UPDATE CASCADE;
