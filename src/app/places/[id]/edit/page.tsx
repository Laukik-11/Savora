import Link from "next/link";
import { notFound } from "next/navigation";
import { RestaurantEditor } from "@/components/restaurant-editor";
import { getRestaurant } from "@/lib/restaurants";
import { ExternalPlaces } from "@/components/external-places";
import { PageIntro } from "@/components/page-intro";
import { ArrowLeft } from "lucide-react";

export default async function EditPlace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const restaurant = await getRestaurant(id);
  if (restaurant === "missing") notFound();

  return (
    <main className="form-width interior grid gap-5">
      <Link href={`/places/${encodeURIComponent(id)}`} className="text-link inline-flex min-h-11 items-center gap-2"><ArrowLeft size={17} aria-hidden="true" /> Restaurant</Link>
      <PageIntro title="Edit restaurant" description={restaurant?.name} color="bg-subtle" />
      {restaurant ? <>
        <div className="panel p-5 sm:p-7"><RestaurantEditor restaurant={restaurant} /></div>
        <details className="inline-disclosure">
          <summary className="mb-3 cursor-pointer font-bold">Find missing information</summary>
          <ExternalPlaces restaurantId={restaurant.id} defaultName={restaurant.name}
            city={restaurant.location.city} locality={restaurant.location.locality} />
        </details>
      </> : <p role="alert">Couldn’t load this place. Try again.</p>}
    </main>
  );
}
