import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { storeAPI } from "../services/api";
import { ProductCard } from "../components/ProductCard";
import { RestaurantCard } from "../components/RestaurantCard";
import { FoodItemCard } from "../components/FoodItemCard";
import { PageLoader } from "../components/LoadingSkeleton";
import { EmptyState } from "../components/EmptyState";

export function SearchResultsPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get("q") || "";
  const [results, setResults] = useState({ products: [], restaurants: [], food_items: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    storeAPI
      .search(q)
      .then((res) => {
        if (active) setResults(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q]);

  const total =
    (results.products?.length || 0) +
    (results.restaurants?.length || 0) +
    (results.food_items?.length || 0);

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 28 }}>
          <div>
            <div className="section-eyebrow">Global Search</div>
            <h1 className="section-title">Results for &ldquo;{q}&rdquo;</h1>
            <p className="section-subtitle">Found {total} matches across products, kitchens, and dishes.</p>
          </div>
        </div>

        {loading ? (
          <PageLoader label="Searching catalog..." />
        ) : total === 0 ? (
          <EmptyState
            icon={Search}
            title="No matches found"
            description="Try searching with a broader term like 'coffee', 'lamp', 'pizza', or 'ramen'."
          />
        ) : (
          <div className="stack" style={{ gap: 44 }}>
            {results.products?.length > 0 && (
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 16 }}>
                  Products ({results.products.length})
                </h2>
                <div className="grid-4">
                  {results.products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            )}

            {results.restaurants?.length > 0 && (
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 16 }}>
                  Restaurants ({results.restaurants.length})
                </h2>
                <div className="grid-2">
                  {results.restaurants.map((r) => (
                    <RestaurantCard key={r.id} restaurant={r} />
                  ))}
                </div>
              </div>
            )}

            {results.food_items?.length > 0 && (
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 16 }}>
                  Food Items ({results.food_items.length})
                </h2>
                <div className="grid-4">
                  {results.food_items.map((f) => (
                    <FoodItemCard key={f.id} item={f} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
