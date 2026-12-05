import Link from "next/link";
import { notFound } from "next/navigation";
import { RestaurantCard } from "@/components/restaurant-card";
import { getLibrary } from "@/lib/library";
import { getRestaurant } from "@/lib/restaurants";
import { PersonalPlace } from "@/components/personal-place";
import { PlanButton } from "@/components/decision-controls";

export default async function PlacePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ feedback?: string; planned?: string }>;
}) {
  const [{ id }, { feedback, planned }] = await Promise.all([params, searchParams]);
  const [restaurant, library] = await Promise.all([getRestaurant(id), getLibrary()]);
  if (restaurant === "missing") notFound();
  const saved = library?.places.find(place => place.restaurantId === id);

  return (
    <main className="mx-auto grid w-[calc(100%-2rem)] max-w-180 gap-5 py-6">
      <Link href="/" className="w-fit font-bold text-accent">← Discover</Link>
      {restaurant ? (
        <>
          <Link href={`/places/${encodeURIComponent(id)}/edit`} className="w-fit font-bold text-accent">Edit restaurant information</Link>
          <RestaurantCard restaurant={restaurant} detail signals={saved} savedNote={saved?.isSaved ? saved.note : undefined} feedbackId={feedback} />
          {!restaurant.isIllustrative && (planned === "1"
            ? <p role="status" className="font-bold">Place imported and dining plan saved. Savora will ask later if you went.</p>
            : <PlanButton key={id} restaurantId={id} />)}
          {saved && <section className="grid gap-3 border border-outline bg-surface p-5">
            <h2 className="text-xl font-bold">Your library</h2>
            <PersonalPlace place={saved} showSignals={false} />
          </section>}
        </>
      ) : <p role="alert">Couldn’t load this place. Try refreshing the page.</p>}
    </main>
  );
}
