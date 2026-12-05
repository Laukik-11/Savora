import express from "express";
import { cuisines, restaurants } from "./modules/restaurants/restaurant.routes";
import { library } from "./modules/library/library.routes";
import { handleApiError } from "./middleware/api-error";
import { external } from "./modules/external-places/external.routes";
import { recommendations } from "./modules/recommendations/recommendation.routes";
import { decisions } from "./modules/decisions/decision.routes";

export const app = express();
app.disable("x-powered-by");

app.use("/restaurants", restaurants);
app.use("/cuisines", cuisines);
app.use("/library", library);
app.use("/external-places", external);
app.use("/recommendations", recommendations);
app.use("/dining-intentions", decisions);

app.use((_request, response) => {
  response.status(404).json({ error: { message: "Route not found" } });
});

app.use(handleApiError);
