import { json, Router } from "express";
import { getCuisines, getLocalities, getRestaurant, getRestaurants, saveRestaurant } from "./restaurant.controller";

export const restaurants = Router();
restaurants.get("/", getRestaurants);
restaurants.get("/localities", getLocalities);
restaurants.get("/:id", getRestaurant);
restaurants.post("/", json({ limit: "16kb" }), saveRestaurant);
restaurants.patch("/:id", json({ limit: "16kb" }), saveRestaurant);

export const cuisines = Router();
cuisines.get("/", getCuisines);
