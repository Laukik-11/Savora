import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { app } from "./app";
import { db } from "./db";
import { recommend } from "./modules/recommendations/recommendation.service";
import express from "express";
import { handleApiError } from "./middleware/api-error";
import { geoapify } from "./modules/external-places/geoapify";
import { externalSearchService } from "./modules/external-places/external.service";
import { createExternalRouter } from "./modules/external-places/external.routes";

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

    await t.test("imports distinct outlets and keeps personal data separate", async () => {
      async function write(path: string, method: string, body?: object) {
        return fetch(`${baseUrl}${path}`, {
          method, headers: { "content-type": "application/json" },
          body: body && JSON.stringify(body),
        });
      }
      const outlet = {
        name: prefix, type: "Café", description: "Test outlet", address: "10, Test Road",
        locality: "Test locality", city: prefix, latitude: 12.97, longitude: 77.64,
        cuisines: [`${prefix}-Cuisine-0`],
      };
      try {
        const invalid = await write("/restaurants", "POST", { ...outlet, longitude: null });
        assert.equal(invalid.status, 400);
        const created = await write("/restaurants", "POST", outlet);
        assert.equal(created.status, 201);
        const { id } = await created.json();
        const duplicate = await write("/restaurants", "POST", { ...outlet, name: prefix.toUpperCase(), address: "10 Test Road" });
        assert.equal(duplicate.status, 409);
        assert.equal((await duplicate.json()).error.duplicateId, id);
        const other = await write("/restaurants", "POST", { ...outlet, address: "20 Test Road" });
        assert.equal(other.status, 201);
        const otherId = (await other.json()).id;
        assert.equal((await write(`/restaurants/${otherId}`, "PATCH", outlet)).status, 409);
        assert.equal((await write(`/restaurants/${id}`, "PATCH", { ...outlet, description: "Updated summary" })).status, 200);
        const discover = await fetch(`${baseUrl}/restaurants?city=${prefix}&limit=20`);
        const rows = (await discover.json()).data;
        assert.equal(rows.length, 2);
        assert.equal(rows.find((row: { id: string }) => row.id === id).description, "Updated summary");
        assert.deepEqual(rows.find((row: { id: string }) => row.id === id).coordinates, { latitude: 12.97, longitude: 77.64 });

        const initialUrl = `https://example.com/${prefix}/reel`;
        const add = await write("/library/places", "POST", { restaurantId: id, sourceUrl: initialUrl });
        assert.equal(add.status, 200);
        const { id: saveId } = await add.json();
        const place = `/library/places/${saveId}`;
        assert.equal((await write(place, "PATCH", { visitStatus: "VISITED", rating: 6 })).status, 400);
        assert.equal((await write(place, "PATCH", { visitStatus: "VISITED", rating: 5, dishes: ["Banana cake"], note: "Window seat" })).status, 204);
        const source = await write(`${place}/sources`, "POST", { url: "https://www.youtube.com/watch?v=test", note: "Mentioned the cake" });
        assert.equal(source.status, 200);
        const sourcePath = `${place}/sources/${(await source.json()).id}`;
        assert.equal((await write(sourcePath, "PATCH", { url: "https://www.youtube.com/watch?v=test", note: "New context" })).status, 204);

        const playlistIds = await Promise.all(["one", "two"].map(async suffix => {
          const response = await write("/library/playlists", "POST", { name: `${prefix}-${suffix}` });
          assert.equal(response.status, 200);
          return (await response.json()).id;
        }));
        for (const playlistId of playlistIds) {
          assert.equal((await write(`/library/playlists/${playlistId}/places/${saveId}`, "PUT", { note: "For a visit" })).status, 204);
        }
        assert.equal((await write(`/library/playlists/${playlistIds[1]}`, "PATCH", { name: `${prefix}-renamed` })).status, 204);
        assert.equal((await write(`/library/playlists/${playlistIds[0]}`, "DELETE")).status, 204);
        assert.equal((await write(place, "PATCH", { isSaved: false })).status, 204);
        const library = await (await fetch(`${baseUrl}/library`)).json();
        const saved = library.places.find((item: { id: string }) => item.id === saveId);
        assert.equal(saved.isSaved, false);
        assert.equal(saved.rating, 5);
        assert.deepEqual(saved.dishes, ["Banana cake"]);
        assert.equal(saved.sources.length, 2);
        assert.ok(saved.sources.some((item: { note: string }) => item.note === "New context"));
        const retained = library.playlists.find((item: { id: string }) => item.id === playlistIds[1]);
        assert.equal(retained.name, `${prefix}-renamed`);
        assert.equal(retained.entries.length, 1);
        assert.equal((await write(sourcePath, "DELETE")).status, 204);
        assert.equal(await db.discoverySource.count({ where: { savedPlaceId: saveId } }), 1);
        assert.ok(await db.restaurant.findUnique({ where: { id } }));
        const restaurant = await (await fetch(`${baseUrl}/restaurants/${id}`)).json();
        assert.equal(restaurant.note, undefined);
        assert.equal(restaurant.rating, undefined);

        const link = await write("/library/places", "POST", { sourceUrl: `https://example.com/${prefix}/standalone` });
        const linkId = (await link.json()).id;
        assert.equal((await write(`/library/places/${linkId}`, "PATCH", { restaurantId: otherId })).status, 204);
        assert.equal(await db.discoverySource.count({ where: { savedPlaceId: linkId } }), 1);
      } finally {
        await db.playlist.deleteMany({ where: { name: { startsWith: prefix } } });
        await db.savedPlace.deleteMany({ where: {
          OR: [{ restaurant: { city: prefix } }, { sourceUrl: { startsWith: `https://example.com/${prefix}` } }],
        } });
        await db.restaurant.deleteMany({ where: { city: prefix } });
      }
    });

    await t.test("reactions, visit history and optional feedback persist independently of bookmarks", async () => {
      const restaurantId = restaurantIds[1];
      const base = `${baseUrl}/library/restaurants/${restaurantId}`;
      const write = (url: string, method: string, body?: object) => fetch(url, {
        method, headers: { "content-type": "application/json" }, body: body && JSON.stringify(body),
      });
      const read = async () => {
        const response = await fetch(`${baseUrl}/library`);
        assert.equal(response.status, 200);
        const library = await response.json();
        return library.places.find((place: { restaurantId: string }) => place.restaurantId === restaurantId);
      };
      try {
        assert.equal((await write(`${base}/reaction`, "PUT", { reaction: "LIKE" })).status, 204);
        let personal = await read();
        assert.equal(personal.reaction, "LIKE");
        assert.equal(personal.isSaved, false);
        assert.equal(personal.visitStatus, null);
        assert.deepEqual(personal.visits, []);
        assert.equal((await write(`${base}/reaction`, "PUT", { reaction: "DISLIKE" })).status, 204);
        assert.equal((await read()).reaction, "DISLIKE");
        assert.equal((await write(`${base}/reaction`, "PUT", { reaction: null })).status, 204);

        const firstId = randomUUID();
        const first = await write(`${base}/visits`, "POST", { requestId: firstId });
        assert.equal(first.status, 200);
        const visit = await first.json();
        assert.ok(visit.confirmedAt);
        const duplicateInitial = await write(`${base}/visits`, "POST", { requestId: randomUUID() });
        assert.equal((await duplicateInitial.json()).id, visit.id);
        const repeatId = randomUUID();
        const repeats = await Promise.all([1, 2].map(() => write(`${base}/visits`, "POST", { requestId: repeatId, repeat: true })));
        assert.ok(repeats.every(response => response.ok));
        const [repeat, replay] = await Promise.all(repeats.map(response => response.json()));
        assert.notEqual(repeat.id, visit.id);
        assert.equal(repeat.id, replay.id);

        const updated = await write(`${base}/visits/${repeat.id}`, "PATCH", {
          experience: "GOOD", revisit: "YES", standouts: ["FOOD", "FOOD", "SERVICE"], feedback: "Quiet table",
        });
        assert.equal(updated.status, 200);
        assert.deepEqual((await updated.json()).standouts, ["FOOD", "SERVICE"]);
        assert.equal((await write(`${base}/visits/${repeat.id}`, "PATCH", { experience: null })).status, 200);
        const save = await write(`${baseUrl}/library/places`, "POST", { restaurantId, note: "Keep this" });
        assert.equal(save.status, 200);
        personal = await read();
        const personalUrl = `${baseUrl}/library/places/${personal.id}`;
        assert.equal((await write(personalUrl, "PATCH", { rating: 4, isSaved: false })).status, 204);
        personal = await read();
        assert.equal(personal.visitStatus, "VISITED");
        assert.equal(personal.isSaved, false);
        assert.equal(personal.rating, 4);
        assert.equal(personal.note, "Keep this");
        assert.equal(personal.visits.length, 2);
        assert.equal(personal.visits.find((record: { id: string }) => record.id === repeat.id).feedback, "Quiet table");

        assert.equal((await write(`${base}/visits/${repeat.id}`, "DELETE")).status, 204);
        assert.equal((await write(`${base}/visits`, "POST", { requestId: repeatId, repeat: true })).status, 409);
        assert.equal((await read()).visitStatus, "VISITED");
        assert.equal((await write(`${base}/visits/${visit.id}`, "DELETE")).status, 204);
        personal = await read();
        assert.equal(personal.visitStatus, null);
        assert.equal(personal.rating, 4);
        assert.deepEqual(personal.visits, []);
      } finally {
        await db.savedPlace.deleteMany({ where: { restaurantId } });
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

test("external search, import and enrichment with mocked Geoapify responses", async () => {
  const marker = `external-${randomUUID()}`;
  const importedId = `${marker}-geo-import`;
  const enrichmentId = `${marker}-geo-existing`;
  const calls: URL[] = [];
  const fixtureProvider = geoapify("test-key", async input => {
    const url = new URL(String(input));
    calls.push(url);
    assert.equal(url.searchParams.get("apiKey"), "test-key");
    if (url.pathname.includes("/geocode/")) {
      assert.equal(url.searchParams.get("filter"), "countrycode:in");
      return Response.json({ results: [{
        country_code: "in", result_type: "suburb", lat: 12.97, lon: 77.64,
        bbox: { lon1: 77.6, lat1: 12.9, lon2: 77.7, lat2: 13 },
      }] });
    }
    if (url.searchParams.get("name") === "rate-limited") return new Response("", { status: 429 });
    return Response.json({ features: [...[importedId, enrichmentId].map((place_id, index) => ({ properties: {
      place_id, name: `${marker} Café ${index}`, city: marker,
      suburb: "Indiranagar", formatted: `${index} Test Road`,
      lat: 12.971, lon: 77.641, website: "https://example.com/cafe",
      categories: ["catering", "catering.cafe"], datasource: { raw: { cuisine: "south_indian" } },
    } })), { properties: { name: "Missing provider ID" } }, ...(url.searchParams.get("filter")?.endsWith(",8500") ? [{
      properties: { place_id: "no-city", name: "Another Outlet", lat: 12.98, lon: 77.61, categories: ["catering.cafe"] },
    }] : [])] });
  });
  const testApp = express();
  testApp.use("/external-places", createExternalRouter(externalSearchService(fixtureProvider)));
  testApp.use(handleApiError);
  const server = testApp.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const post = (path: string, body: object) => fetch(`http://127.0.0.1:${address.port}/external-places${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });

  try {
    const playlist = await db.playlist.create({ data: { name: marker } });
    const lookup = await post("/search", { name: "Café", city: "Bengaluru", locality: "Indiranagar" });
    assert.equal(lookup.status, 200);
    const places = await lookup.json();
    assert.equal(places.length, 2);
    assert.equal(places[0].type, "Café");
    assert.deepEqual(places[0].cuisines, ["south indian"]);
    assert.equal(calls[1].searchParams.get("filter"), "rect:77.6,12.9,77.7,13");
    const nearby = await post("/search", { city: "Bengaluru", nearby: { latitude: 12.97, longitude: 77.64 } });
    assert.ok((await nearby.json())[0].distanceMeters > 0);
    assert.equal(calls[2].searchParams.get("filter"), "circle:77.64,12.97,3000");
    const farther = await post("/search", { nearby: { latitude: 12.97, longitude: 77.64 }, radiusKm: 8.5 });
    assert.equal(calls[3].searchParams.get("filter"), "circle:77.64,12.97,8500");
    assert.equal((await farther.json()).find((place: { providerPlaceId: string }) => place.providerPlaceId === "no-city").city, "");
    assert.equal((await post("/search", { name: "rate-limited", city: "Bengaluru", locality: "Indiranagar" })).status, 429);
    assert.equal(calls.filter(call => call.pathname.includes("/geocode/")).length, 1);

    const { provider, providerPlaceId, ...restaurant } = places[0];
    assert.equal(provider, "geoapify");
    const edited = { ...restaurant, address: "Reviewed address" };
    const body = { providerPlaceId, restaurant: edited, save: true, playlistId: playlist.id };
    assert.equal((await post("/import", { ...body, providerPlaceId: "unknown" })).status, 409);
    const planId = randomUUID();
    const imported = await post("/import", { ...body, planId });
    assert.equal(imported.status, 201);
    const { id } = await imported.json();
    assert.equal((await db.diningIntention.findUnique({ where: { id: planId } }))?.restaurantId, id);
    assert.equal((await post("/import", { ...body, planId })).status, 201);
    const repeat = await post("/import", { ...body, restaurant: { ...edited, address: "Different spelling" } });
    assert.equal(repeat.status, 409);
    assert.equal((await repeat.json()).error.duplicateId, id);
    const saved = await db.savedPlace.findUniqueOrThrow({ where: { restaurantId: id }, include: { entries: true } });
    assert.equal(saved.entries[0].playlistId, playlist.id);

    const manual = await db.restaurant.create({ data: {
      name: marker, city: marker, locality: "Manual neighbourhood", type: "Restaurant",
      address: "Manual address", description: "Manual description", savedPlace: { create: { note: "Keep this" } },
    } });
    const enriched = await post(`/enrich/${manual.id}`, { providerPlaceId: enrichmentId });
    assert.equal(enriched.status, 204);
    const updated = await db.restaurant.findUniqueOrThrow({ where: { id: manual.id }, include: { savedPlace: true, sources: true } });
    assert.equal(updated.address, "Manual address");
    assert.equal(updated.locality, "Manual neighbourhood");
    assert.equal(updated.savedPlace?.note, "Keep this");
    assert.equal(updated.website, "https://example.com/cafe");
    assert.equal(updated.latitude, 12.971);
    assert.equal(updated.sources[0].providerPlaceId, enrichmentId);
    assert.equal((await post(`/enrich/${id}`, { providerPlaceId: enrichmentId })).status, 409);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await db.playlist.deleteMany({ where: { name: marker } });
    await db.diningIntention.deleteMany({ where: { restaurant: { city: marker } } });
    await db.savedPlace.deleteMany({ where: { restaurant: { city: marker } } });
    await db.restaurant.deleteMany({ where: { city: marker } });
    await db.$disconnect();
  }
});

test("recommendations use current preferences and tolerate provider failures", async () => {
  const prefix = `recommend-${randomUUID()}`;
  const fixture = await db.restaurant.create({ data: {
    name: prefix, city: prefix, locality: "Test locality", address: "Test address", type: "Café", description: "Test café",
  } });
  const demo = await db.restaurant.create({ data: {
    name: `${prefix} sample`, city: prefix, locality: "Test locality", address: "Test address", type: "Café", description: "Test café",
    isIllustrative: true,
  } });
  const http = app.listen(0, "127.0.0.1");
  await once(http, "listening");
  const address = http.address();
  assert.ok(address && typeof address !== "string");
  async function post(body: unknown) {
    return fetch(`http://127.0.0.1:${address && typeof address !== "string" ? address.port : 0}/recommendations`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  }
  try {
    const cold = await post({ city: prefix, budget: 500, occasion: "Quiet" });
    assert.equal(cold.status, 200);
    const result = await cold.json();
    assert.equal(result.recommendations.length, 1);
    assert.equal(result.recommendations[0].restaurant.id, fixture.id);
    assert.match(result.warnings.join(" "), /Budget.*unverified.*Occasion/u);
    assert.equal((await post({ city: prefix, maxDistanceKm: 3 })).status, 400);
    await db.savedPlace.create({ data: { restaurantId: fixture.id, reaction: "DISLIKE", isSaved: false, visitStatus: null } });
    assert.deepEqual((await (await post({ city: prefix })).json()).recommendations, []);
    await db.savedPlace.update({ where: { restaurantId: fixture.id }, data: { reaction: "LIKE" } });
    assert.ok((await (await post({ city: prefix })).json()).recommendations[0].reasons.includes("You liked this restaurant"));

    const local = result.recommendations[0];
    const dependencies = { catalog: async () => [local], signals: async () => [] };
    const fallback = await recommend({ city: prefix, includeExternal: true }, {
      ...dependencies, external: async () => { throw new Error("upstream"); },
    });
    assert.equal(fallback.recommendations.length, 1);
    assert.match(fallback.warnings.join(" "), /External search is unavailable/u);
    const deduplicated = await recommend({ city: prefix, includeExternal: true }, {
      ...dependencies, external: async () => [{
        provider: "geoapify", providerPlaceId: "external-id", existingRestaurantId: fixture.id,
        city: prefix, locality: "Test locality", address: "Test address", name: prefix,
        type: "Café", description: "", cuisines: [], latitude: null, longitude: null,
      }],
    });
    assert.equal(deduplicated.recommendations.length, 1);
  } finally {
    await new Promise<void>((resolve, reject) => http.close(error => error ? reject(error) : resolve()));
    await db.savedPlace.deleteMany({ where: { restaurantId: fixture.id } });
    await db.restaurant.deleteMany({ where: { id: { in: [fixture.id, demo.id] } } });
    await db.$disconnect();
  }
});

test("external expansion respects relevance and uses coordinates without adding a city", async () => {
  const local = Array.from({ length: 6 }, (_, i) => ({ key: `local:${i}`, restaurant: {
    id: String(i), name: `Restaurant ${i}`, type: "Restaurant", description: "",
    cuisines: [], location: { city: "Pune", locality: "Koregaon Park", address: String(i) },
    coordinates: { latitude: 18.53, longitude: 73.89 },
  } }));
  const nearby = { latitude: 18.53, longitude: 73.89 };
  let calls = 0;
  const external = async (query: import("../shared/external-place").ExternalSearch) => {
    calls++;
    assert.deepEqual(query.nearby, nearby);
    assert.equal(query.city, undefined);
    assert.equal(query.radiusKm, 8);
    assert.equal(query.category, "cafe");
    return [{ provider: "geoapify" as const, providerPlaceId: "pune-coffee", name: "Coffee House", cuisines: [],
      type: "Café", description: "", city: "Pune", locality: "Koregaon Park", address: "Lane 5", latitude: 18.54, longitude: 73.89 }];
  };
  const source = { catalog: async () => local, signals: async () => [], external };
  const query = { nearby, maxDistanceKm: 8, includeExternal: true };
  await recommend(query, source);
  assert.equal(calls, 0);
  const result = await recommend({ ...query, craving: "coffee" }, source);
  assert.equal(calls, 1);
  assert.equal(result.recommendations[0].restaurant.location.city, "Pune");
  assert.equal(result.recommendations[0].key, "geoapify:pune-coffee");
});

test("dining intentions expire, snooze, cancel and confirm one visit under concurrent retries", async () => {
  const outlet = await db.restaurant.create({ data: {
    name: `dining-${randomUUID()}`, city: "Pune", locality: "Test locality", address: "Test address", type: "Café", description: "",
  } });
  const http = app.listen(0, "127.0.0.1");
  await once(http, "listening");
  const address = http.address();
  assert.ok(address && typeof address !== "string");
  const request = (path: string, method = "GET", body?: object) => fetch(`http://127.0.0.1:${address.port}/dining-intentions${path}`, {
    method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined,
  });
  const id = randomUUID();
  const due = { promptAfter: new Date(Date.now() - 60_000) };
  const answer = (id: string, answer: string) => request(`/${id}`, "PATCH", { answer });
  try {
    for (let i = 0; i < 2; i++) assert.equal((await request("", "POST", { requestId: id, restaurantId: outlet.id })).status, 200);
    assert.equal(await db.savedPlace.count({ where: { restaurantId: outlet.id } }), 0);
    assert.notEqual((await (await request("/prompt")).json())?.id, id);
    await db.diningIntention.update({ where: { id }, data: due });
    assert.equal((await (await request("/prompt")).json()).id, id);
    assert.equal((await answer(id, "not-yet")).status, 200);
    assert.notEqual((await (await request("/prompt")).json())?.id, id);
    await db.diningIntention.update({ where: { id }, data: due });
    const confirmations = await Promise.all([answer(id, "yes"), answer(id, "yes")]);
    const [first, second] = await Promise.all(confirmations.map(response => response.json()));
    assert.ok(first.visitId);
    assert.deepEqual(first, second);
    const place = await db.savedPlace.findUniqueOrThrow({ where: { restaurantId: outlet.id }, include: { visits: true } });
    assert.equal(place.visits.length, 1);
    assert.equal(place.visits[0].experience, null);
    assert.equal(place.isSaved, false);
    assert.equal(place.reaction, null);
    assert.equal(place.visitStatus, "VISITED");
    for (const status of ["CHANGED_PLANS", "EXPIRED"] as const) {
      const plan = randomUUID();
      await request("", "POST", { requestId: plan, restaurantId: outlet.id });
      if (status === "EXPIRED") {
        await db.diningIntention.update({ where: { id: plan }, data: { ...due, expiresAt: new Date(Date.now() - 1000) } });
        assert.notEqual((await (await request("/prompt")).json())?.id, plan);
      }
      await answer(plan, status === "EXPIRED" ? "yes" : "changed-plans");
      assert.equal((await db.diningIntention.findUniqueOrThrow({ where: { id: plan } })).status, status);
    }
    assert.equal(await db.visit.count({ where: { savedPlaceId: place.id } }), 1);
  } finally {
    await new Promise<void>((resolve, reject) => http.close(error => error ? reject(error) : resolve()));
    await db.diningIntention.deleteMany({ where: { restaurantId: outlet.id } });
    await db.savedPlace.deleteMany({ where: { restaurantId: outlet.id } });
    await db.restaurant.delete({ where: { id: outlet.id } });
    await db.$disconnect();
  }
});
