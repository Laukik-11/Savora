import type { Restaurant } from "@/types/restaurant";

type RestaurantCardProps = {
  restaurant: Restaurant;
};

export function RestaurantCard({ restaurant }: RestaurantCardProps) {
  return (
    <article className="restaurant-card" aria-labelledby={`name-${restaurant.id}`}>
      <div className="card-heading">
        <span className="restaurant-type">{restaurant.type}</span>
        <span className="outlet-label">{restaurant.location.locality}</span>
      </div>

      <h3 id={`name-${restaurant.id}`}>{restaurant.name}</h3>
      <p className="restaurant-location">
        {restaurant.location.locality}, {restaurant.location.city}
      </p>
      <p className="restaurant-description">{restaurant.description}</p>

      <ul className="cuisines" aria-label="Cuisines">
        {restaurant.cuisines.map((cuisine) => (
          <li key={cuisine}>{cuisine}</li>
        ))}
      </ul>
    </article>
  );
}
