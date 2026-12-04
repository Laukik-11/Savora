// One restaurant represents one physical outlet.
export type Restaurant = {
  id: string;
  name: string;
  type: string;
  cuisines: string[];
  location: {
    locality: string;
    city: string;
    address: string;
  };
  description: string;
  listingUrl?: string;
  coordinates?: { latitude: number; longitude: number };
};

export type RestaurantPage = {
  data: Restaurant[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

export type RestaurantFilters = {
  search?: string;
  city?: string;
  locality?: string;
  cuisine?: string;
  sort?: "name" | "createdAt";
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
  includeSavedNotes?: boolean;
};
