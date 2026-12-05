import Link from "next/link";
import { notFound } from "next/navigation";
import { RestaurantCard } from "@/components/restaurant-card";
import { getLibrary } from "@/lib/library";
import { getRestaurant } from "@/lib/restaurants";
import { PersonalPlace } from "@/components/personal-place";
import { PlanButton } from "@/components/decision-controls";
import { ArrowLeft, Pencil } from "lucide-react";

export default async function PlacePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ feedback?: string; planned?: string }>;
}) {
  const [{ id }, { feedback, planned }] = await Promise.all([params, searchParams]);
  const [restaurant, library] = await Promise.all([getRestaurant(id), getLibrary()]);
  if (restaurant === "missing") notFound();
  const saved = library?.places.find(place => place.restaurantId === id);

  return (
    <main className="form-width interior grid gap-4 sm:gap-5">
      <Link href="/explore" className="text-link inline-flex min-h-11 items-center gap-2"><ArrowLeft size={17} aria-hidden="true" /> Explore places</Link>
      {restaurant ? (
        <>
          <RestaurantCard restaurant={restaurant} detail signals={saved} placeId={saved?.id} savedNote={saved?.isSaved ? saved.note : undefined} feedbackId={feedback} />
          {!restaurant.isIllustrative && (planned === "1"
            ? <p role="status" className="font-bold">Place imported and dining plan saved. Savora will ask later if you went.</p>
            : <PlanButton key={id} restaurantId={id} />)}
          {saved && <section className="panel grid gap-3 p-5 sm:p-7">
            <h2 className="text-2xl font-bold tracking-tight">Your library</h2>
            <PersonalPlace place={saved} showSignals={false} playlists={library?.playlists} />
          </section>}
          <Link href={`/places/${encodeURIComponent(id)}/edit`} className="text-link inline-flex min-h-11 items-center gap-2 text-sm">
            <Pencil size={16} aria-hidden="true" /> Edit restaurant information
          </Link>
        </>
      ) : <p role="alert">Couldn’t load this place. Try refreshing the page.</p>}
    </main>
  );
}
