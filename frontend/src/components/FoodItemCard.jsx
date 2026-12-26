import { Plus, Clock, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useCurrency } from "../context/CurrencyContext";
import { resolveImageUrl } from "../services/api";
import { RatingPill } from "./RatingStars";

export function FoodItemCard({ item, showRestaurant = true }) {
  const { addFoodItem } = useCart();
  const { formatPrice } = useCurrency();
  const hasDiscount =
    item.discount_price && Number(item.discount_price) < Number(item.price);
  const canOrder = item.is_available && item.restaurant_is_open && item.restaurant_is_available;

  return (
    <article className="card">
      <div className="card-media">
        {item.image ? (
          <img src={resolveImageUrl(item.image)} alt={item.name} loading="lazy" />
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
            {item.category_name}
          </div>
        )}
        <div className="card-media-badges">
          {hasDiscount ? (
            <span className="badge badge-accent">{item.discount_percent}% OFF</span>
          ) : item.is_recommended ? (
            <span className="badge badge-warning">Chef's Pick</span>
          ) : (
            <span />
          )}
          <RatingPill rating={item.rating} />
        </div>
      </div>

      <div className="card-body">
        <div className="card-meta-row">
          <span className="row" style={{ gap: 6 }}>
            <span className={`diet-dot ${item.is_veg ? "" : "non-veg"}`} title={item.is_veg ? "Vegetarian" : "Non-Vegetarian"} />
            <span>{item.category_name}</span>
            {item.is_spicy && <Flame size={13} color="var(--danger)" title="Spicy" />}
          </span>
          <span className="row" style={{ gap: 4 }}>
            <Clock size={12} />
            {item.prep_time_minutes}m
          </span>
        </div>

        <h3 className="card-title">{item.name}</h3>

        {showRestaurant && (
          <Link
            to={`/restaurants/${item.restaurant}`}
            style={{ fontSize: 12.5, fontWeight: 700, color: "var(--accent)" }}
          >
            {item.restaurant_name}
          </Link>
        )}

        <p className="card-desc">{item.description}</p>

        <div className="card-footer">
          <div className="price-group">
            <span className="price-current">{formatPrice(item.effective_price)}</span>
            {hasDiscount && <span className="price-strike">{formatPrice(item.price)}</span>}
          </div>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            disabled={!canOrder}
            onClick={() => addFoodItem(item.id, 1)}
          >
            <Plus size={14} />
            {canOrder ? "Add" : "Closed"}
          </button>
        </div>
      </div>
    </article>
  );
}
