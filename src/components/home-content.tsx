import { ArrowDownRight, ArrowRight, ArrowUpRight, Bookmark, Coffee, Compass, Dice5, MapPin, Pizza } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getRecommendations } from "@/app/recommend/actions";
import { DiningFollowup } from "@/components/dining-prompt";
import { FoodArt } from "@/components/food-art";
import { CollectionCover } from "@/components/collection-cover";
import { SearchBox } from "@/components/search-box";
import { Sparkle, Wordmark } from "@/components/brand";
import { getDiningPrompt } from "@/lib/dining";
import { getLibrary } from "@/lib/library";
import type { SavedPlace } from "@shared/library";

const categories = [
  { name: "Coffee & cafés", term: "café", art: "coffee", color: "bg-soft" },
  { name: "Pizza", term: "pizza", art: "pizza", color: "bg-lavender" },
  { name: "Biryani", term: "biryani", art: "biryani", color: "bg-highlight" },
  { name: "Burgers", term: "burgers", art: "burger", color: "bg-apricot" },
] as const;

const searchLink = (search: string) => `/search?${new URLSearchParams({ search })}`;

export function HomeHero() {
  return <section aria-labelledby="home-title" className="relative isolate mx-auto grid justify-items-center pb-9 pt-11 text-center sm:pb-11 sm:pt-17 lg:pt-18">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden sm:block">
      <FoodArt art="diner" className="absolute -left-3 top-[17%] w-[23%] max-w-58 -rotate-9 lg:left-1 lg:top-[15%]" />
      <FoodArt art="pizza" className="absolute -right-1 top-[20%] w-[21%] max-w-55 rotate-12 lg:right-2" />
    </div>
    <Sparkle size={25} className="mb-3 text-tomato sm:hidden" />
    <h1 id="home-title" className="max-w-208 text-[clamp(2.55rem,8.1vw,6.25rem)] leading-[.91] font-bold tracking-[-.09em] sm:max-w-[71%]">
      Good food.<br /><span className="text-tomato">Better discoveries.</span>
    </h1>
    <p className="mt-4 px-1 text-[.94rem] font-medium text-muted sm:mt-5 sm:text-lg">Your cravings, your taste, your next favourite place.</p>
    <div className="mt-6 w-full sm:mt-8"><SearchBox hero /></div>
    <div className="mt-3 flex max-w-176 flex-wrap justify-center gap-1.5 sm:mt-4 sm:gap-2" aria-label="Suggested searches">
      <Link className="chip-link" href={searchLink("café")}><Coffee size={15} /> Coffee & cafés</Link>
      <Link className="chip-link" href={searchLink("pizza")}><Pizza size={15} /> Pizza</Link>
      <Link className="chip-link" href="/recommend?nearby=1"><MapPin size={15} /> Something nearby</Link>
      <Link className="chip-link" href="/recommend?pick=surprise"><Dice5 size={15} /> Surprise me</Link>
    </div>
  </section>;
}

function SavedForLater({ places }: { places: SavedPlace[] }) {
  if (!places.length) return null;
  return <section className="grid gap-4" aria-labelledby="saved-for-later">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 id="saved-for-later" className="section-title">Saved for a delicious day.</h2>
      <Link href="/saved?filter=want" className="text-link inline-flex items-center gap-2">Want to visit <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {places.map(place => place.restaurantId && <li key={place.id}>
        <Link href={`/places/${encodeURIComponent(place.restaurantId)}`} className="panel lift flex h-full items-center gap-3 p-4">
          <Bookmark size={19} aria-hidden="true" className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1"><strong className="block wrap-anywhere leading-tight">{place.restaurant?.name}</strong>
            {place.restaurant?.locality && <span className="text-sm text-muted">{place.restaurant.locality}</span>}</span>
          <ArrowUpRight size={18} className="shrink-0" aria-hidden="true" />
        </Link>
      </li>)}
    </ul>
  </section>;
}

export async function HomeContent() {
  const [{ result }, library, prompt] = await Promise.all([getRecommendations({}), getLibrary(), getDiningPrompt()]);
  const pick = result?.recommendations.find(item => !item.external && !item.restaurant.isIllustrative);
  const reason = pick?.reasons[0] === "No visit recorded for this catalog outlet" ? "A new place to try" : pick?.reasons[0];
  const saved = (library?.places ?? []).filter(place => place.restaurantId && place.isSaved && place.visitStatus !== "VISITED").slice(0, 3);
  const playlists = library?.playlists.slice(0, 4) ?? [];

  return <div className="grid gap-11 pb-12 sm:gap-15">
    <section aria-labelledby="for-you-title" className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="section-title" id="for-you-title">Made for your taste<span className="text-accent">.</span></h2>
        <Link className="text-link inline-flex items-center gap-1.5" href="/recommend">All recommendations <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.43fr_1fr] lg:grid-rows-2">
        <Link href={pick ? `/places/${encodeURIComponent(pick.restaurant.id)}` : "/recommend"}
          className="lift relative isolate grid min-h-52 content-between overflow-hidden rounded-bento bg-highlight p-5 sm:col-span-2 sm:min-h-59 sm:p-7 lg:col-span-1 lg:row-span-2 lg:min-h-82 lg:p-8">
          <p className="eyebrow flex items-center gap-2"><Sparkle size={18} />{pick ? "Today’s pick" : "Recommendations"}</p>
          <FoodArt art="chef" className="absolute right-0 bottom-0 -z-10 w-[43%] max-w-70 sm:right-4 lg:right-1 lg:bottom-1" />
          <div className="grid w-[60%] gap-2">
            <h3 className="wrap-anywhere text-[clamp(1.72rem,4.2vw,3.65rem)] leading-[.99] font-bold tracking-[-.06em]">{pick ? pick.restaurant.name : "Find your next favourite"}</h3>
            {pick && <p className="text-sm font-medium sm:text-base">{[pick.restaurant.location.locality, reason].filter(Boolean).join(" · ")}</p>}
            <span className="mt-1 flex items-center gap-1.5 text-sm font-bold">{pick ? "See the place" : "Get a recommendation"} <ArrowUpRight size={17} aria-hidden="true" /></span>
          </div>
        </Link>
        <Link href="/recommend?mode=explore" className="lift relative isolate grid min-h-35 content-center gap-2 overflow-hidden rounded-bento bg-lavender p-5 sm:p-6">
          <FoodArt art="map" className="absolute -right-1 -bottom-2 -z-10 w-[43%] max-w-43" />
          <h3 className="max-w-[63%] text-[clamp(1.5rem,3vw,2.35rem)] leading-none font-bold tracking-[-.055em]">Somewhere new</h3>
          <p className="flex items-center gap-1.5 text-sm font-semibold">Explore new places <ArrowUpRight size={16} aria-hidden="true" /></p>
        </Link>
        <Link href="/recommend?mode=revisit" className="lift relative isolate grid min-h-35 content-center gap-2 overflow-hidden rounded-bento bg-soft p-5 sm:p-6">
          <FoodArt art="heart" className="absolute -right-1 -bottom-3 -z-10 w-[43%] max-w-43 rotate-5" />
          <h3 className="max-w-[64%] text-[clamp(1.5rem,3vw,2.35rem)] leading-none font-bold tracking-[-.055em]">Old favourites</h3>
          <p className="flex items-center gap-1.5 text-sm font-semibold">Find a place to revisit <ArrowUpRight size={16} aria-hidden="true" /></p>
        </Link>
      </div>
    </section>

    <DiningFollowup prompt={prompt} />

    <section aria-labelledby="categories-title" className="grid gap-4">
      <h2 className="section-title" id="categories-title">What’s on your mind?</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {categories.map(category => <Link key={category.term} href={searchLink(category.term)}
          className={`lift relative isolate flex min-h-32 items-end overflow-hidden rounded-card p-3.5 sm:min-h-40 sm:p-5 ${category.color}`}>
          {category.art === "burger" ? <Image src="/food-artwork/burger.webp" alt="" width={440} height={440}
            sizes="(min-width: 1024px) 145px, (min-width: 640px) 150px, 115px"
            className="absolute -top-1 right-0 -z-10 w-[64%] max-w-39 rotate-6 object-contain" /> :
            <FoodArt art={category.art} className="absolute -top-2 -right-2 -z-10 w-[71%] max-w-42 sm:-right-1" />}
          <h3 className="text-[clamp(1.02rem,2.25vw,1.6rem)] leading-none font-bold tracking-[-.05em]">{category.name}</h3>
          <ArrowUpRight size={17} className="absolute right-2.5 bottom-2.5 hidden sm:block" aria-hidden="true" />
        </Link>)}
      </div>
    </section>

    <SavedForLater places={saved} />

    <section className="panel flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6" aria-labelledby="nearby-title">
      <div className="flex min-w-0 items-center gap-3"><span className="icon-button border-0 bg-highlight" aria-hidden="true"><Compass size={22} /></span>
        <div className="grid gap-1"><h2 id="nearby-title" className="text-xl leading-tight font-bold tracking-tight">Explore nearby</h2>
          <p className="text-sm text-muted">Use your location or browse by neighbourhood.</p></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link className="button button-primary" href="/recommend?nearby=1"><MapPin size={17} aria-hidden="true" /> Find nearby</Link>
        <Link className="button" href="/explore?filters=1#filters">Choose an area</Link>
      </div>
    </section>

    {playlists.length > 0 && <section className="grid gap-4" aria-labelledby="collections-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="collections-title" className="section-title">Your collections.</h2>
        <Link href="/saved#collections" className="text-link">All collections</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{playlists.map((playlist, index) => (
        <Link key={playlist.id} href={`/saved?collection=${encodeURIComponent(playlist.id)}#playlist-${playlist.id}`} className="lift rounded-card">
          <CollectionCover playlist={playlist} index={index} />
        </Link>
      ))}</div>
    </section>}

    <section className="relative isolate grid min-h-45 content-center gap-3 overflow-hidden rounded-bento bg-apricot p-5 sm:min-h-57 sm:p-8" aria-labelledby="home-import">
      <FoodArt art="phone" className="absolute right-0 bottom-0 -z-10 w-[39%] max-w-62 sm:right-9" />
      <div className="grid max-w-[68%] gap-2.5">
        <h2 id="home-import" className="section-title">Spotted something tasty?</h2>
        <p className="text-sm sm:text-base">Save that reel, restaurant or friend’s recommendation.</p>
        <div className="mt-1 flex flex-wrap gap-2">
          <Link className="button button-dark" href="/places/new">Add a place <ArrowDownRight size={16} aria-hidden="true" /></Link>
          <Link className="button" href="/saved#save-link">Save a link</Link>
        </div>
      </div>
    </section>
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-outline pt-5">
      <Wordmark /><p className="text-sm text-muted">Good food. Better discoveries.</p>
    </footer>
  </div>;
}
