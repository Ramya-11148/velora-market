import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Store } from "lucide-react";
import { storeAPI } from "../services/api";
import { useDebounce } from "../hooks/useDebounce";
import { RestaurantCard } from "../components/RestaurantCard";
import { CardSkeletonGrid } from "../components/LoadingSkeleton";
import { EmptyState } from "../components/EmptyState";

export function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const debouncedSearch = useDebounce(search, 280);
  const category = searchParams.get("category") || "";

  useEffect(() => {
    storeAPI.getFoodCategories().then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {};
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (category) params.category = category;

    storeAPI
      .getRestaurants(params)
      .then((res) => {
        if (active) setRestaurants(res.data);
      })
      .catch(() => {
        if (active) setRestaurants([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, category]);

  const setCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set("category", slug);
    else next.delete("category");
    setSearchParams(next);
  };

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 22 }}>
          <div>
            <div className="section-eyebrow accent">Velora Kitchens</div>
            <h1 className="section-title">Restaurants &amp; Food Delivery</h1>
            <p className="section-subtitle">
              Click any restaurant to browse its complete menu and order fresh meals with Cash on Delivery.
            </p>
          </div>
          <span className="badge badge-accent">{restaurants.length} kitchens</span>
        </div>

        <div className="chip-row" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`chip accent ${!category ? "active" : ""}`}
            onClick={() => setCategory("")}
          >
            All Food Categories
          </button>
          {categories.map((fc) => (
            <button
              key={fc.id}
              type="button"
              className={`chip accent ${category === fc.slug ? "active" : ""}`}
              onClick={() => setCategory(category === fc.slug ? "" : fc.slug)}
            >
              {fc.name} ({fc.item_count})
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 440 }}>
            <Search size={16} className="nav-search-icon" />
            <input
              className="input"
              style={{ paddingLeft: 40, borderRadius: 999 }}
              placeholder="Search restaurants by name, cuisine, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="muted text-xs" style={{ fontWeight: 600 }}>
            Note: Food items from one restaurant per order.
          </span>
        </div>

        {loading ? (
          <CardSkeletonGrid count={4} columns="grid-2" />
        ) : restaurants.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No restaurants found"
            description="Try searching another cuisine or clearing the food category filter."
            action={
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                }}
              >
                Show All Restaurants
              </button>
            }
          />
        ) : (
          <div className="grid-2">
            {restaurants.map((rest) => (
              <RestaurantCard key={rest.id} restaurant={rest} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
