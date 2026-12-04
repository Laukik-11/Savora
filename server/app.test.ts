import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { app } from "./app";
import { db } from "./db";

test("PostgreSQL-backed restaurant API and relationship constraints", async (t) => {
  // Create only our own temporary fixtures; never clear the developer's tables.
  const prefix = `test-${randomUUID()}`;
  const restaurantIds = [`${prefix}-one`, `${prefix}-two`];
  const cuisineIds = [`${prefix}-cuisine-one`, `${prefix}-cuisine-two`];
  const server = app.listen(0, "127.0.0.1");

  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    await db.$transaction(async (tx) => {
      await tx.restaurant.createMany({
        data: restaurantIds.map((id, index) => ({
          id,
          name: "Test restaurant with two outlets",
          type: "Cafe",
          description: "Temporary integration test fixture",
          address: "Test address",
          locality: index === 0 ? "First locality" : "Second locality",
          city: "Test city",
          ...(index === 0 && { latitude: 12.9794, longitude: 77.6406, listingUrl: "https://example.com/outlet" }),
        })),
      });
      await tx.cuisine.createMany({
        data: cuisineIds.map((id, index) => ({ id, name: `${prefix}-Cuisine-${index}` })),
      });
      await tx.restaurantCuisine.createMany({
        data: cuisineIds.map((cuisineId) => ({ restaurantId: restaurantIds[0], cuisineId })),
      });
    });

    await t.test("HTTP response reads database rows and maps cuisines to the frontend contract", async () => {
      const response = await fetch(`${baseUrl}/restaurants`);
      assert.equal(response.status, 200);
      assert.match(response.headers.get("content-type") ?? "", /application\/json/);
      const data = await response.json();
      assert.ok(Array.isArray(data));
      const branches = data.filter((restaurant) => restaurantIds.includes(restaurant.id));
      assert.equal(branches.length, 2);
      const first = branches.find((restaurant) => restaurant.id === restaurantIds[0]);
      const second = branches.find((restaurant) => restaurant.id === restaurantIds[1]);
      assert.equal(first.location.locality, "First locality");
      assert.deepEqual(first.coordinates, { latitude: 12.9794, longitude: 77.6406 });
      assert.equal(first.listingUrl, "https://example.com/outlet");
      assert.equal(second.coordinates, undefined);
      assert.deepEqual(first.cuisines, [`${prefix}-Cuisine-0`, `${prefix}-Cuisine-1`]);
      assert.deepEqual(second.cuisines, [], "An outlet without cuisines must still be returned");
    });

    await t.test("details resolve a physical outlet and distinguish invalid and missing IDs", async () => {
      const detail = await fetch(`${baseUrl}/restaurants/${restaurantIds[0]}`);
      assert.equal(detail.status, 200);
      assert.deepEqual((await detail.json()).cuisines, [`${prefix}-Cuisine-0`, `${prefix}-Cuisine-1`]);
      assert.equal((await fetch(`${baseUrl}/restaurants/${prefix}-missing`)).status, 404);
      assert.equal((await fetch(`${baseUrl}/restaurants/invalid%20id`)).status, 400);
    });

    await t.test("database filters combine and paginate with deterministic ties", async () => {
      const list = async (query: Record<string, string>) => {
        const response = await fetch(`${baseUrl}/restaurants?${new URLSearchParams(query)}`);
        assert.equal(response.status, 200);
        return response.json();
      };
      const common = { city: "TEST CITY", search: "TEMPORARY fixture", sort: "name", order: "desc" };
      const matches = await list({ ...common, cuisine: `${prefix}-CUISINE-0` });
      assert.ok(matches.some((restaurant: { id: string }) => restaurant.id === restaurantIds[0]));
      assert.ok(!matches.some((restaurant: { id: string }) => restaurant.id === restaurantIds[1]));
      const first = await list({ ...common, page: "1", limit: "1" });
      const second = await list({ ...common, page: "2", limit: "1" });
      assert.equal(first.data[0].id, restaurantIds[0]);
      assert.equal(second.data[0].id, restaurantIds[1]);
      assert.deepEqual(first.pagination, { page: 1, limit: 1, total: 2, totalPages: 2, hasNextPage: true, hasPreviousPage: false });
      assert.equal(second.pagination.hasNextPage, false);
      assert.deepEqual((await list({ ...common, page: "3", limit: "1" })).data, []);
      assert.deepEqual(await list({ search: `${prefix}-%_` }), []);
      const empty = await list({ city: prefix, limit: "1" });
      assert.deepEqual(empty.data, []);
      assert.equal(empty.pagination.totalPages, 0);
    });

    await t.test("rejects invalid query values and lists cuisines once in order", async () => {
      for (const query of ["page=0", "limit=101", "page=1.5", "sort=description", "order=down", "search=a&search=b", "city=%20"]) {
        const response = await fetch(`${baseUrl}/restaurants?${query}`);
        assert.equal(response.status, 400, query);
        assert.equal(typeof (await response.json()).error.message, "string");
      }
      const response = await fetch(`${baseUrl}/cuisines`);
      assert.equal(response.status, 200);
      const cuisines = await response.json();
      assert.deepEqual(cuisines.filter((entry: { id: string }) => cuisineIds.includes(entry.id)), [
        { id: cuisineIds[0], name: `${prefix}-Cuisine-0` },
        { id: cuisineIds[1], name: `${prefix}-Cuisine-1` },
      ]);
    });

    await t.test("duplicate assignments and dangling foreign keys are rejected by PostgreSQL", async () => {
      await assert.rejects(
        db.restaurantCuisine.create({ data: { restaurantId: restaurantIds[0], cuisineId: cuisineIds[0] } }),
        { code: "P2002" },
      );
      await assert.rejects(
        db.restaurantCuisine.create({ data: { restaurantId: `${prefix}-missing`, cuisineId: cuisineIds[0] } }),
        { code: "P2003" },
      );
      await assert.rejects(
        db.cuisine.delete({ where: { id: cuisineIds[0] } }),
        { code: "P2003" },
      );
    });

    await t.test("local saves and playlist memberships survive repeated requests", async () => {
      const write = (path: string, body: object, method = "POST") =>
        fetch(`${baseUrl}/library${path}`, {
          method,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
      const sourceUrl = `https://example.com/${prefix}`;
      try {
        const saves = await Promise.all([
          write("/places", { restaurantId: restaurantIds[0], note: "Try the banana cake" }),
          write("/places", { restaurantId: restaurantIds[0] }),
        ]);
        assert.ok(saves.every(response => response.ok));
        const [first, second] = await Promise.all(saves.map(response => response.json()));
        assert.equal(first.id, second.id);
        assert.ok((await write("/places", { sourceUrl })).ok);
        assert.equal((await write("/places", { sourceUrl: "javascript:alert(1)" })).status, 400);
        assert.equal((await write("/places", { restaurantId: `${prefix}-missing` })).status, 404);
        const playlistResponse = await write("/playlists", { name: prefix });
        assert.equal(playlistResponse.status, 200);
        const playlist = await playlistResponse.json();
        const entryPath = `/playlists/${playlist.id}/places/${first.id}`;
        const entries = await Promise.all([
          write(entryPath, { note: "Bring Arjun here" }, "PUT"),
          write(entryPath, { note: "Bring Arjun here" }, "PUT"),
        ]);
        assert.ok(entries.every(response => response.status === 204));
        const read = await fetch(`${baseUrl}/library`);
        assert.equal(read.status, 200);
        const library = await read.json();
        assert.equal(library.places.find((place: { id: string }) => place.id === first.id).note, "Try the banana cake");
        assert.deepEqual(library.playlists.find((item: { id: string }) => item.id === playlist.id).entries, [
          { playlistId: playlist.id, savedPlaceId: first.id, note: "Bring Arjun here" },
        ]);
        const search = await fetch(`${baseUrl}/restaurants?search=banana+Arjun&includeSavedNotes=true`);
        assert.ok((await search.json()).some((restaurant: { id: string }) => restaurant.id === restaurantIds[0]));
      } finally {
        await db.playlist.deleteMany({ where: { name: prefix } });
        await db.savedPlace.deleteMany({ where: { OR: [{ restaurantId: restaurantIds[0] }, { sourceUrl }] } });
      }
    });

    await t.test("deleting an outlet removes its assignments, not the shared cuisines", async () => {
      await db.restaurant.delete({ where: { id: restaurantIds[0] } });
      assert.equal(await db.restaurantCuisine.count({ where: { restaurantId: restaurantIds[0] } }), 0);
      assert.equal(await db.cuisine.count({ where: { id: { in: cuisineIds } } }), 2);
    });

    await t.test("missing routes return JSON 404", async () => {
      const missing = await fetch(`${baseUrl}/does-not-exist`);
      assert.equal(missing.status, 404);
      assert.deepEqual(await missing.json(), { error: { message: "Route not found" } });
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeIdleConnections();
    });
    try {
      await db.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
      await db.cuisine.deleteMany({ where: { id: { in: cuisineIds } } });
    } finally {
      await db.$disconnect();
    }
  }
});
