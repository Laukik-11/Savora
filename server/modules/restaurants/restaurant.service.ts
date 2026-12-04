import type { Restaurant, RestaurantFilters, RestaurantPage } from "../../../shared/restaurant";
import { findRestaurants } from "./restaurant.repository";

export async function listRestaurants(filters: RestaurantFilters): Promise<Restaurant[] | RestaurantPage> {
  if (filters.page === undefined && filters.limit === undefined) {
    return (await findRestaurants(filters)).data;
  }

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const { data, total } = await findRestaurants(filters, { skip: (page - 1) * limit, take: limit });
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
}
