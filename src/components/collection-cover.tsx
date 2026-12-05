import { ArrowUpRight } from "lucide-react";
import { FoodArt, type Art } from "@/components/food-art";
import type { Playlist } from "@shared/library";

const colors = ["bg-lavender", "bg-soft", "bg-apricot", "bg-highlight"];
const artwork: Art[] = ["scrapbook", "coffee", "heart", "biryani"];

export function CollectionCover({ playlist, index }: { playlist: Playlist; index: number }) {
  const count = playlist.entries.length;
  return <span className={`collection-cover ${colors[index % colors.length]}`}>
    <FoodArt art={artwork[index % artwork.length]} className="collection-art" />
    <strong className="max-w-[70%] wrap-anywhere text-lg leading-tight">{playlist.name}</strong>
    <span className="mt-1 text-sm font-medium">{count} {count === 1 ? "place" : "places"}</span>
    <ArrowUpRight size={18} className="absolute right-3 bottom-3" aria-hidden="true" />
  </span>;
}
