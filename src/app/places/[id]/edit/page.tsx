import Link from "next/link";
import { notFound } from "next/navigation";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { getRestaurant } from "@/lib/restaurants";
import { ExternalPlaces } from "@/components/external-places";

export default async function EditPlace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const restaurant = await getRestaurant(id);
  if (restaurant === "missing") notFound();

  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-180 gap-5 py-6">
      <Link href={`/places/${encodeURIComponent(id)}`} className="font-bold text-accent">← Restaurant</Link>
      <h1 className="text-display">Edit restaurant</h1>
      {restaurant ? <>
        <RestaurantEditor restaurant={restaurant} />
        <details className="border border-outline bg-surface p-4">
          <summary className="mb-3 cursor-pointer font-bold">Find missing information</summary>
          <ExternalPlaces restaurantId={restaurant.id} defaultName={restaurant.name}
            city={restaurant.location.city} locality={restaurant.location.locality} />
        </details>
      </> : <p role="alert">Couldn’t load this place. Try again.</p>}
    </main>
  );
}
