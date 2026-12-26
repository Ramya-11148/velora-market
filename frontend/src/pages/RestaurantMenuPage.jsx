import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, MapPin, Phone, Search, UtensilsCrossed } from "lucide-react";
import { storeAPI, resolveImageUrl } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";
import { useDebounce } from "../hooks/useDebounce";
import { FoodItemCard } from "../components/FoodItemCard";
import { RatingPill } from "../components/RatingStars";
import { CardSkeletonGrid, PageLoader } from "../components/LoadingSkeleton";
import { EmptyState } from "../components/EmptyState";

export function RestaurantMenuPage() {
  const { id } = useParams();
  const { formatPrice } = useCurrency();
  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [vegOnly, setVegOnly] = useState(false);

  useEffect(() => {
    let active = true;
    const isInitial = !restaurant;
    if (isInitial) setLoading(true);
    else setMenuLoading(true);

    const params = {};
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (selectedCategory) params.category = selectedCategory;
    if (vegOnly) params.is_veg = "true";

    storeAPI
      .getRestaurantMenu(id, params)
      .then((res) => {
        if (!active) return;
        setRestaurant(res.data.restaurant);
        setCategories(res.data.categories || []);
        setItems(res.data.items || []);
      })
      .catch(() => {
        if (active && isInitial) setRestaurant(null);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setMenuLoading(false);
        }
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, debouncedSearch, selectedCategory, vegOnly]);

  if (loading) return <PageLoader label="Loading restaurant menu..." />;
  if (!restaurant) {
    return (
      <section className="section">
        <div className="container">
          <div className="alert alert-error">Restaurant not found.</div>
          <Link to="/restaurants" className="btn btn-outline" style={{ marginTop: 14 }}>
            <ArrowLeft size={15} /> Back to Restaurants
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section-tight">
      <div className="container">
        <Link
          to="/restaurants"
          className="row text-sm secondary"
          style={{ marginBottom: 20, width: "fit-content", fontWeight: 600 }}
        >
          <ArrowLeft size={15} /> All Restaurants
        </Link>

        {/* Restaurant Header */}
        <div className="restaurant-hero">
          <div className="restaurant-hero-content">
            <div className="row" style={{ gap: 10 }}>
              <span className="badge badge-accent">{restaurant.cuisine_type}</span>
              <span className={`badge ${restaurant.is_open ? "badge-success" : "badge-danger"}`}>
                {restaurant.is_open ? "Open Now" : "Closed"}
              </span>
              <RatingPill rating={restaurant.rating} count={restaurant.review_count} />
            </div>

            <h1 className="font-display" style={{ fontSize: "clamp(28px, 3.4vw, 42px)" }}>
              {restaurant.name}
            </h1>
            <p className="secondary" style={{ fontSize: 15, lineHeight: 1.65 }}>
              {restaurant.description}
            </p>

            <div className="row" style={{ gap: 18, fontSize: 13.5, color: "var(--ink-secondary)" }}>
              <span className="row" style={{ gap: 6 }}>
                <MapPin size={15} color="var(--accent)" />
                {restaurant.address || restaurant.location}
              </span>
              <span className="row" style={{ gap: 6 }}>
                <Clock size={15} color="var(--accent)" />
                {restaurant.opening_time?.slice(0, 5)} – {restaurant.closing_time?.slice(0, 5)}
              </span>
              {restaurant.phone && (
                <span className="row" style={{ gap: 6 }}>
                  <Phone size={15} color="var(--accent)" />
                  {restaurant.phone}
                </span>
              )}
            </div>

            <div className="row" style={{ gap: 14, paddingTop: 6 }}>
              <span className="badge badge-neutral">
                Delivery ETA: {restaurant.estimated_delivery_minutes} mins
              </span>
              <span className="badge badge-neutral">
                Delivery Fee: {formatPrice(restaurant.delivery_fee)}
              </span>
            </div>
          </div>

          <div className="restaurant-hero-media">
            {restaurant.image && (
              <img src={resolveImageUrl(restaurant.image)} alt={restaurant.name} />
            )}
          </div>
        </div>

        {/* Menu Filter Toolbar */}
        <div className="toolbar">
          <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 400 }}>
            <Search size={16} className="nav-search-icon" />
            <input
              className="input"
              style={{ paddingLeft: 40, borderRadius: 999 }}
              placeholder={`Search ${restaurant.name} menu...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="row" style={{ gap: 10 }}>
            <button
              type="button"
              className={`chip primary ${vegOnly ? "active" : ""}`}
              onClick={() => setVegOnly((v) => !v)}
            >
              <span className="row" style={{ gap: 6 }}>
                <span className="diet-dot" /> Veg Only
              </span>
            </button>
          </div>
        </div>

        <div className="chip-row" style={{ marginBottom: 22 }}>
          <button
            type="button"
            className={`chip accent ${!selectedCategory ? "active" : ""}`}
            onClick={() => setSelectedCategory("")}
          >
            Full Menu
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`chip accent ${selectedCategory === cat.slug ? "active" : ""}`}
              onClick={() =>
                setSelectedCategory(selectedCategory === cat.slug ? "" : cat.slug)
              }
            >
              {cat.name}
            </button>
          ))}
        </div>

        {menuLoading ? (
          <CardSkeletonGrid count={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No menu items match your filter"
            description="Try clearing the search or category filter to view all dishes."
            action={
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("");
                  setVegOnly(false);
                }}
              >
                Reset Menu Filters
              </button>
            }
          />
        ) : (
          <div className="grid-4">
            {items.map((item) => (
              <FoodItemCard key={item.id} item={item} showRestaurant={false} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
