import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Search,
  Sparkles,
  ShoppingBag,
  UtensilsCrossed,
  Flame,
  Tag,
  Package,
  Truck,
} from "lucide-react";
import { storeAPI } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";
import { ProductCard } from "../components/ProductCard";
import { RestaurantCard } from "../components/RestaurantCard";
import { FoodItemCard } from "../components/FoodItemCard";
import { CardSkeletonGrid } from "../components/LoadingSkeleton";

export function HomePage() {
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    storeAPI
      .getHome()
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setError("Could not load storefront data from the server. Please verify the Express backend is running.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-card">
            <div>
              <span className="badge badge-primary">
                <Sparkles size={13} /> One Marketplace · Two Experiences
              </span>
              <h1 className="hero-title">
                Thoughtful <em>goods</em> &amp; neighborhood <em>kitchens</em>, delivered together.
              </h1>
              <p className="hero-copy">
                Shop curated homeware, tech, and daily essentials alongside hot artisan dishes from
                top local restaurants — all in one seamless experience with Cash on Delivery.
              </p>

              <form
                onSubmit={handleHeroSearch}
                className="row"
                style={{
                  background: "#fff",
                  border: "1px solid var(--border-strong)",
                  borderRadius: 999,
                  padding: "6px 6px 6px 18px",
                  maxWidth: 490,
                  marginBottom: 22,
                  boxShadow: "var(--shadow-xs)",
                  flexWrap: "nowrap",
                }}
              >
                <Search size={18} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
                <input
                  type="search"
                  placeholder="Try 'headphones', 'biryani', or 'pizza'..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    flex: 1,
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    fontSize: 14,
                    minWidth: 0,
                  }}
                />
                <button type="submit" className="btn btn-dark btn-sm">
                  Search
                </button>
              </form>

              <div className="hero-actions">
                <Link to="/products" className="btn btn-primary btn-lg">
                  <ShoppingBag size={17} /> Shop Products
                </Link>
                <Link to="/restaurants" className="btn btn-accent btn-lg">
                  <UtensilsCrossed size={17} /> Order Food
                </Link>
              </div>

              <div className="hero-metrics">
                <div>
                  <div className="hero-metric-value">{data?.stats?.products_count ?? "16+"}</div>
                  <div className="hero-metric-label">Curated Products</div>
                </div>
                <div>
                  <div className="hero-metric-value">{data?.stats?.restaurants_count ?? "4"}</div>
                  <div className="hero-metric-label">Partner Kitchens</div>
                </div>
                <div>
                  <div className="hero-metric-value">{data?.stats?.food_items_count ?? "20+"}</div>
                  <div className="hero-metric-label">Fresh Menu Dishes</div>
                </div>
                <div>
                  <div className="hero-metric-value">COD</div>
                  <div className="hero-metric-label">Pay at Delivery</div>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <img src="/velora_hero.jpg" alt="Velora curated products and artisan food spread" />
              <div className="hero-float-card">
                <div className="row" style={{ gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 11,
                      background: "var(--primary-soft)",
                      color: "var(--primary)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Truck size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>Free product delivery over {formatPrice(75)}</div>
                    <div className="muted text-xs">Fresh restaurant orders in 25–35 mins</div>
                  </div>
                </div>
                <span className="badge badge-success">Live Catalog</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginTop: 20 }}>
              {error}
            </div>
          )}
        </div>
      </section>

      {/* Product Categories */}
      <section className="section-tight">
        <div className="container">
          <div className="section-header" style={{ marginBottom: 22 }}>
            <div>
              <div className="section-eyebrow">Browse Retail</div>
              <h2 className="section-title">Product Categories</h2>
            </div>
            <Link to="/products" className="section-link">
              All products <ArrowRight size={15} />
            </Link>
          </div>

          <div className="category-strip">
            {(data?.product_categories || []).map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${cat.slug}`}
                className="category-pill-card"
              >
                <span className="category-icon-box">
                  <Package size={20} />
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{cat.name}</div>
                  <div className="muted text-xs">{cat.product_count} items</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">
                <Sparkles size={13} /> Handpicked
              </div>
              <h2 className="section-title">Featured Products</h2>
              <p className="section-subtitle">Customer favorites across tech, living, and wellness.</p>
            </div>
            <Link to="/products?featured=true" className="section-link">
              View all featured <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : (
            <div className="grid-4">
              {(data?.featured_products || []).slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Special Offers Banner */}
      <section className="section-tight">
        <div className="container">
          <div className="offer-banner">
            <div>
              <span className="badge" style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}>
                <Tag size={13} /> Limited-Time Savings
              </span>
              <h2>Up to 25% off curated essentials this week.</h2>
              <p>
                Discover discounted headphones, kitchenware, skincare sets, and chef signature
                combos — all verified directly from our live catalog.
              </p>
              <Link
                to="/products?on_sale=true"
                className="btn btn-accent btn-lg"
                style={{ boxShadow: "none" }}
              >
                Explore Special Offers <ArrowRight size={16} />
              </Link>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
              }}
            >
              {(data?.special_offers || []).slice(0, 2).map((offer) => (
                <Link
                  key={offer.id}
                  to={`/products/${offer.id}`}
                  style={{
                    background: "rgba(255,255,255,0.1)",
                    border: "1px solid rgba(255,255,255,0.18)",
                    borderRadius: 16,
                    padding: 14,
                    color: "#fff",
                  }}
                >
                  <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4 }}>
                    Save {offer.discount_percent}%
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>{offer.name}</div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>
                    {formatPrice(offer.effective_price)}
                    <span
                      style={{
                        fontSize: 12,
                        textDecoration: "line-through",
                        opacity: 0.65,
                        marginLeft: 6,
                      }}
                    >
                      {formatPrice(offer.price)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Restaurants & Food Categories */}
      <section className="section section-surface" style={{ marginTop: 32 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow accent">
                <UtensilsCrossed size={13} /> Fresh From Local Kitchens
              </div>
              <h2 className="section-title">Popular Restaurants</h2>
              <p className="section-subtitle">
                Browse menus, filter dishes, and order directly with Cash on Delivery.
              </p>
            </div>
            <Link to="/restaurants" className="section-link accent">
              All restaurants <ArrowRight size={15} />
            </Link>
          </div>

          <div className="chip-row" style={{ marginBottom: 24 }}>
            {(data?.food_categories || []).map((fc) => (
              <Link key={fc.id} to={`/restaurants?category=${fc.slug}`} className="chip">
                {fc.name} ({fc.item_count})
              </Link>
            ))}
          </div>

          {loading ? (
            <CardSkeletonGrid count={4} columns="grid-2" />
          ) : (
            <div className="grid-2">
              {(data?.popular_restaurants || []).map((rest) => (
                <RestaurantCard key={rest.id} restaurant={rest} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recommended Food Items */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow accent">
                <Flame size={13} /> Chef Recommendations
              </div>
              <h2 className="section-title">Recommended Food Items</h2>
              <p className="section-subtitle">Highest-rated dishes loved across every kitchen.</p>
            </div>
            <Link to="/restaurants" className="section-link accent">
              Explore menus <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : (
            <div className="grid-4">
              {(data?.recommended_food_items || []).slice(0, 8).map((item) => (
                <FoodItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trending Products */}
      <section className="section section-surface">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Most Popular</div>
              <h2 className="section-title">Trending Products</h2>
              <p className="section-subtitle">Fastest-moving picks loved by our shoppers.</p>
            </div>
            <Link to="/products?ordering=popular" className="section-link">
              Browse trending <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : (
            <div className="grid-4">
              {(data?.trending_products || []).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently Added Products */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="section-eyebrow">Just Arrived</div>
              <h2 className="section-title">Recently Added Products</h2>
              <p className="section-subtitle">Latest additions synced directly from our catalog.</p>
            </div>
            <Link to="/products?ordering=newest" className="section-link">
              View newest <ArrowRight size={15} />
            </Link>
          </div>
          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : (
            <div className="grid-4">
              {(data?.recently_added_products || []).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
