import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingBag, Truck, ShieldCheck, CheckCircle2 } from "lucide-react";
import { storeAPI, resolveImageUrl } from "../services/api";
import { useCart } from "../context/CartContext";
import { useCurrency } from "../context/CurrencyContext";
import { RatingPill } from "../components/RatingStars";
import { PageLoader } from "../components/LoadingSkeleton";
import { ProductCard } from "../components/ProductCard";

export function ProductDetailPage() {
  const { id } = useParams();
  const { addProduct } = useCart();
  const { formatPrice } = useCurrency();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQuantity(1);
    storeAPI
      .getProduct(id)
      .then((res) => {
        if (!active) return;
        setProduct(res.data);
        return storeAPI.getProducts({ category: res.data.category_slug, page_size: 4 });
      })
      .then((relRes) => {
        if (!active || !relRes) return;
        const list = (relRes.data.results || relRes.data || []).filter((p) => String(p.id) !== String(id));
        setRelated(list.slice(0, 4));
      })
      .catch(() => {
        if (active) setError("This product could not be found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <PageLoader label="Loading product details..." />;
  if (error || !product) {
    return (
      <section className="section">
        <div className="container">
          <div className="alert alert-error">{error || "Product not found."}</div>
          <Link to="/products" className="btn btn-outline" style={{ marginTop: 16 }}>
            <ArrowLeft size={15} /> Back to Products
          </Link>
        </div>
      </section>
    );
  }

  const hasDiscount =
    product.discount_price && Number(product.discount_price) < Number(product.price);
  const inStock = product.is_available && product.stock > 0;

  return (
    <section className="section-tight">
      <div className="container">
        <Link
          to="/products"
          className="row text-sm secondary"
          style={{ marginBottom: 24, width: "fit-content", fontWeight: 600 }}
        >
          <ArrowLeft size={15} /> Back to Products
        </Link>

        <div className="detail-grid">
          <div className="detail-image">
            {product.image ? (
              <img src={resolveImageUrl(product.image)} alt={product.name} />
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
                {product.name}
              </div>
            )}
          </div>

          <div className="stack" style={{ gap: 18 }}>
            <div className="row" style={{ gap: 10 }}>
              <Link to={`/products?category=${product.category_slug}`} className="badge badge-primary">
                {product.category_name}
              </Link>
              {product.brand && <span className="badge badge-neutral">{product.brand}</span>}
              {hasDiscount && (
                <span className="badge badge-accent">Save {product.discount_percent}%</span>
              )}
            </div>

            <h1 className="font-display" style={{ fontSize: "clamp(28px, 3.2vw, 40px)" }}>
              {product.name}
            </h1>

            <div className="row" style={{ gap: 16 }}>
              <RatingPill rating={product.rating} count={product.review_count} />
              <span
                className="text-sm"
                style={{
                  fontWeight: 700,
                  color: inStock ? "var(--success)" : "var(--danger)",
                }}
              >
                {inStock ? `${product.stock} in stock` : "Currently out of stock"}
              </span>
              {product.sku && <span className="muted text-xs">SKU: {product.sku}</span>}
            </div>

            <div className="price-group" style={{ gap: 12 }}>
              <span style={{ fontSize: 32, fontWeight: 800 }}>
                {formatPrice(product.effective_price)}
              </span>
              {hasDiscount && (
                <span className="price-strike" style={{ fontSize: 18 }}>
                  {formatPrice(product.price)}
                </span>
              )}
            </div>

            <p className="secondary" style={{ fontSize: 15.5, lineHeight: 1.7 }}>
              {product.description}
            </p>

            <div className="row" style={{ gap: 14, paddingTop: 6 }}>
              <div className="qty-stepper">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  disabled={!inStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ flex: 1 }}
                disabled={!inStock}
                onClick={() => addProduct(product.id, quantity)}
              >
                <ShoppingBag size={18} />
                {inStock ? "Add to Cart" : "Out of Stock"}
              </button>
            </div>

            <div
              className="panel"
              style={{
                background: "var(--surface)",
                display: "grid",
                gap: 12,
                padding: 18,
              }}
            >
              <div className="row text-sm" style={{ gap: 10 }}>
                <Truck size={17} color="var(--primary)" />
                <span>Free delivery on product orders over {formatPrice(75)}.</span>
              </div>
              <div className="row text-sm" style={{ gap: 10 }}>
                <CheckCircle2 size={17} color="var(--primary)" />
                <span>Cash on Delivery / Pay at Delivery available.</span>
              </div>
              <div className="row text-sm" style={{ gap: 10 }}>
                <ShieldCheck size={17} color="var(--primary)" />
                <span>Quality-checked stock verified directly from our database.</span>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div style={{ marginTop: 64 }}>
            <h2 className="section-title" style={{ marginBottom: 22 }}>
              More in {product.category_name}
            </h2>
            <div className="grid-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
