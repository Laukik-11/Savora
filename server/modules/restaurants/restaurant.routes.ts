import { Router } from "express";
import { getCuisines, getLocalities, getRestaurant, getRestaurants } from "./restaurant.controller";

export const restaurants = Router();
restaurants.get("/", getRestaurants);
restaurants.get("/localities", getLocalities);
restaurants.get("/:id", getRestaurant);

export const cuisines = Router();
cuisines.get("/", getCuisines);
