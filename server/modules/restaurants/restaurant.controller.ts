import type { Request, Response } from "express";
import { Prisma } from "../../generated/prisma/client";
import { ApiError } from "../../middleware/api-error";
import { findCuisines, findLocalities, findRestaurant } from "./restaurant.repository";
import { restaurantId, restaurantInput, restaurantQuery, reviewedRestaurantInput } from "./restaurant.schema";
import { listRestaurants } from "./restaurant.service";
import { writeRestaurant } from "./restaurant-write.repository";

async function readCatalog<T>(operation: PromiseLike<T>): Promise<T> {
  try {
    return await operation;
  } catch (cause) {
    if (cause instanceof Prisma.PrismaClientKnownRequestError ||
        cause instanceof Prisma.PrismaClientUnknownRequestError ||
        cause instanceof Prisma.PrismaClientInitializationError ||
        cause instanceof Prisma.PrismaClientRustPanicError ||
        (cause instanceof Error && cause.name === "DriverAdapterError")) {
      throw new ApiError(503, "The restaurant service is temporarily unavailable.", { cause });
    }
    throw cause;
  }
}

export async function getRestaurants(request: Request, response: Response) {
  response.set("Cache-Control", "no-store");
  const filters = restaurantQuery.parse(request.query);
  response.json(await readCatalog(listRestaurants(filters)));
}

export async function getRestaurant(request: Request, response: Response) {
  response.set("Cache-Control", "no-store");
  const id = restaurantId.parse(request.params.id);
  const restaurant = await readCatalog(findRestaurant(id));
  if (!restaurant) throw new ApiError(404, "Restaurant not found.");
  response.json(restaurant);
}

export async function getCuisines(_request: Request, response: Response) {
  response.set("Cache-Control", "no-store").json(await readCatalog(findCuisines()));
}

export async function getLocalities(_request: Request, response: Response) {
  response.set("Cache-Control", "no-store").json(await readCatalog(findLocalities()));
}

export async function saveRestaurant(request: Request, response: Response) {
  const id = request.method === "PATCH" ? restaurantId.parse(request.params.id) : undefined;
  const result = await writeRestaurant((id ? reviewedRestaurantInput : restaurantInput).parse(request.body), id);
  if ("duplicateId" in result) {
    response.status(409).json({ error: { message: "This outlet already exists.", duplicateId: result.duplicateId } });
    return;
  }
  response.status(id ? 200 : 201).json(result);
}
