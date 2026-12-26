import { Link } from "react-router-dom";
import { Clock, MapPin, ArrowRight } from "lucide-react";
import { resolveImageUrl } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";
import { RatingPill } from "./RatingStars";

export function RestaurantCard({ restaurant }) {
  const { formatPrice } = useCurrency();
  return (
    <Link to={`/restaurants/${restaurant.id}`} className="card">
      <div className="card-media">
        {restaurant.image ? (
          <img src={resolveImageUrl(restaurant.image)} alt={restaurant.name} loading="lazy" />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ink-muted)",
            }}
          >
            {restaurant.cuisine_type}
          </div>
        )}
        <div className="card-media-badges">
          <span className={`badge ${restaurant.is_open ? "badge-success" : "badge-danger"}`}>
            {restaurant.is_open ? "Open Now" : "Closed"}
          </span>
          <RatingPill rating={restaurant.rating} count={restaurant.review_count} />
        </div>
      </div>

      <div className="card-body">
        <div className="card-meta-row">
          <span style={{ color: "var(--accent)", fontWeight: 700 }}>{restaurant.cuisine_type}</span>
          <span>{restaurant.menu_count} dishes</span>
        </div>

        <h3 className="card-title" style={{ fontSize: 18 }}>
          {restaurant.name}
        </h3>

        <p className="card-desc">{restaurant.description}</p>

        <div className="card-footer" style={{ fontSize: 12.5, color: "var(--ink-secondary)" }}>
          <div className="row" style={{ gap: 12 }}>
            <span className="row" style={{ gap: 4 }}>
              <Clock size={13} />
              {restaurant.estimated_delivery_minutes} min
            </span>
            <span className="row" style={{ gap: 4 }}>
              <MapPin size={13} />
              {restaurant.location.split(",")[0]}
            </span>
          </div>
          <span className="row" style={{ gap: 4, fontWeight: 700, color: "var(--accent)" }}>
            {formatPrice(restaurant.delivery_fee)} fee
            <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
