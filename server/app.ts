import express from "express";
import { listRestaurants } from "./restaurant-repository";
import { library } from "./library";

export const app = express();
app.disable("x-powered-by");

// Express matches the HTTP method and path, then runs this handler.
app.get("/restaurants", async (_request, response) => {
  response.set("Cache-Control", "no-store");
  try {
    const restaurants = await listRestaurants();
    response.json(restaurants);
  } catch (error) {
    console.error("Restaurant database read failed:", error instanceof Error ? error.name : "Unknown error");
    response.status(503).json({
      error: { message: "The restaurant service is temporarily unavailable." },
    });
  }
});

app.use("/library", library);

app.use((_request, response) => {
  response.status(404).json({ error: { message: "Route not found" } });
});
