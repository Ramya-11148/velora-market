import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useCurrency } from "../context/CurrencyContext";
import { resolveImageUrl } from "../services/api";
import { RatingPill } from "./RatingStars";

export function ProductCard({ product }) {
  const { addProduct } = useCart();
  const { formatPrice } = useCurrency();
  const hasDiscount =
    product.discount_price && Number(product.discount_price) < Number(product.price);
  const inStock = product.is_available && product.stock > 0;

  return (
    <article className="card">
      <Link to={`/products/${product.id}`} className="card-media">
        {product.image ? (
          <img src={resolveImageUrl(product.image)} alt={product.name} loading="lazy" />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ink-muted)",
              fontWeight: 600,
            }}
          >
            {product.category_name}
          </div>
        )}
        <div className="card-media-badges">
          {hasDiscount ? (
            <span className="badge badge-accent">{product.discount_percent}% OFF</span>
          ) : product.is_trending ? (
            <span className="badge badge-primary">Trending</span>
          ) : (
            <span />
          )}
          <RatingPill rating={product.rating} />
        </div>
      </Link>

      <div className="card-body">
        <div className="card-meta-row">
          <span>{product.category_name}</span>
          {inStock ? (
            <span style={{ color: product.stock <= 10 ? "var(--warning)" : "var(--success)" }}>
              {product.stock <= 10 ? `Only ${product.stock} left` : "In stock"}
            </span>
          ) : (
            <span style={{ color: "var(--danger)" }}>Out of stock</span>
          )}
        </div>

        <Link to={`/products/${product.id}`} className="card-title">
          {product.name}
        </Link>

        <p className="card-desc">{product.description}</p>

        <div className="card-footer">
          <div className="price-group">
            <span className="price-current">{formatPrice(product.effective_price)}</span>
            {hasDiscount && (
              <span className="price-strike">{formatPrice(product.price)}</span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!inStock}
            onClick={() => addProduct(product.id, 1)}
          >
            <ShoppingBag size={14} />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
