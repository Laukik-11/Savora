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
      assert.deepEqual(first.cuisines, [`${prefix}-Cuisine-0`, `${prefix}-Cuisine-1`]);
      assert.deepEqual(second.cuisines, [], "An outlet without cuisines must still be returned");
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
