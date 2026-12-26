import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, PackageOpen } from "lucide-react";
import { storeAPI } from "../services/api";
import { useDebounce } from "../hooks/useDebounce";
import { ProductCard } from "../components/ProductCard";
import { CardSkeletonGrid } from "../components/LoadingSkeleton";
import { EmptyState } from "../components/EmptyState";

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const debouncedSearch = useDebounce(search, 280);
  const category = searchParams.get("category") || "";
  const ordering = searchParams.get("ordering") || "newest";
  const onSale = searchParams.get("on_sale") === "true";
  const featured = searchParams.get("featured") === "true";

  useEffect(() => {
    storeAPI.getProductCategories().then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      ordering,
      page_size: 48,
    };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (category) params.category = category;
    if (onSale) params.on_sale = "true";
    if (featured) params.featured = "true";

    storeAPI
      .getProducts(params)
      .then((res) => {
        if (active) setProducts(res.data.results || res.data || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, category, ordering, onSale, featured]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearch("");
    setSearchParams({});
  };

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 22 }}>
          <div>
            <div className="section-eyebrow">Velora Retail Store</div>
            <h1 className="section-title">
              {onSale
                ? "Special Offers"
                : featured
                ? "Featured Products"
                : "All Products"}
            </h1>
            <p className="section-subtitle">
              Browse curated goods across tech, homeware, kitchen, style, and wellness.
            </p>
          </div>
          <span className="badge badge-neutral">
            {loading ? "Loading..." : `${products.length} products`}
          </span>
        </div>

        {/* Category Chips */}
        <div className="chip-row" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`chip primary ${!category && !onSale && !featured ? "active" : ""}`}
            onClick={() => resetFilters()}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`chip primary ${category === cat.slug ? "active" : ""}`}
              onClick={() => updateParam("category", category === cat.slug ? "" : cat.slug)}
            >
              {cat.name} ({cat.product_count})
            </button>
          ))}
          <button
            type="button"
            className={`chip accent ${onSale ? "active" : ""}`}
            onClick={() => updateParam("on_sale", onSale ? "" : "true")}
          >
            On Sale
          </button>
        </div>

        {/* Search & Sort Toolbar */}
        <div className="toolbar">
          <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 420 }}>
            <Search size={16} className="nav-search-icon" />
            <input
              className="input"
              style={{ paddingLeft: 40, borderRadius: 999 }}
              placeholder="Search products by name, brand, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="row" style={{ gap: 10 }}>
            <SlidersHorizontal size={15} color="var(--ink-muted)" />
            <select
              className="select"
              style={{ width: "auto", borderRadius: 999, padding: "9px 14px" }}
              value={ordering}
              onChange={(e) => updateParam("ordering", e.target.value)}
            >
              <option value="newest">Newest Arrivals</option>
              <option value="popular">Most Popular</option>
              <option value="-rating">Highest Rated</option>
              <option value="price">Price: Low to High</option>
              <option value="-price">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <CardSkeletonGrid count={8} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            title="No matching products found"
            description="Try adjusting your search keywords or clearing your category filter."
            action={
              <button type="button" className="btn btn-primary" onClick={resetFilters}>
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="grid-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
