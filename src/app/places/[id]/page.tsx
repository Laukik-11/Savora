import Link from "next/link";
import { notFound } from "next/navigation";
import { RestaurantCard } from "@/components/restaurant-card";
import { getLibrary } from "@/lib/library";
import { getRestaurant } from "@/lib/restaurants";

export default async function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [restaurant, library] = await Promise.all([getRestaurant(id), getLibrary()]);
  if (restaurant === "missing") notFound();

  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-180 gap-5 py-6">
      <Link href="/" className="w-fit font-bold text-accent">← Discover</Link>
      {restaurant ? (
        <RestaurantCard restaurant={restaurant} detail
          savedNote={library?.places.find(place => place.restaurantId === id)?.note} />
      ) : <p role="alert">Couldn’t load this place. Try refreshing the page.</p>}
    </main>
  );
}
