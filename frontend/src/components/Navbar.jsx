import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Search, ShoppingBag, User, Menu, X, ShieldCheck, LogOut, Globe } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useCart } from "../context/CartContext";
import { useCurrency } from "../context/CurrencyContext";

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isAdminAuthenticated } = useAdminAuth();
  const { cart, resetLocalCart } = useCart();
  const { countries, countryCode, setCountry } = useCurrency();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setMobileOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = async () => {
    await logout();
    resetLocalCart();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-mark" onClick={() => setMobileOpen(false)}>
          <span className="brand-dot">V</span>
          Velora
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Home
          </NavLink>
          <NavLink to="/products" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Shop Products
          </NavLink>
          <NavLink
            to="/restaurants"
            className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
          >
            Restaurants
          </NavLink>
          {isAdminAuthenticated && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <form className="nav-search" onSubmit={handleSearch}>
          <Search size={16} className="nav-search-icon" />
          <input
            type="search"
            placeholder="Search products, kitchens, dishes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>

        <div className="nav-actions">
          <label
            title="Select country & currency"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "6px 10px",
              borderRadius: 999,
              border: "1px solid var(--border)",
              background: "#fff",
              fontSize: 12.5,
              fontWeight: 600,
              color: "var(--ink)",
              cursor: "pointer",
            }}
          >
            <Globe size={14} color="var(--primary)" />
            <select
              aria-label="Select country and currency"
              value={countryCode}
              onChange={(e) => setCountry(e.target.value)}
              style={{
                border: "none",
                background: "transparent",
                fontSize: 12.5,
                fontWeight: 700,
                color: "var(--ink)",
                outline: "none",
                cursor: "pointer",
                paddingRight: 2,
              }}
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.currency} ({c.symbol})
                </option>
              ))}
            </select>
          </label>

          <Link to="/cart" className="cart-btn" aria-label="Shopping cart">
            <ShoppingBag size={17} />
            <span className="cart-label">Cart</span>
            <span className="cart-badge">{cart.item_count || 0}</span>
          </Link>

          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-soft btn-sm">
              <User size={15} />
              {user.full_name?.split(" ")[0]}
            </Link>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">
              Sign In
            </Link>
          )}

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            background: "#fff",
            borderBottom: "1px solid var(--border)",
            padding: "16px 20px 22px",
            boxShadow: "var(--shadow-md)",
          }}
        >
          <form onSubmit={handleSearch} style={{ position: "relative", marginBottom: 14 }}>
            <Search size={16} className="nav-search-icon" />
            <input
              className="input"
              style={{ paddingLeft: 40, borderRadius: 999 }}
              type="search"
              placeholder="Search products, restaurants, dishes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
          <div className="stack" style={{ gap: 6 }}>
            <div className="row" style={{ gap: 8, padding: "4px 2px 10px" }}>
              <Globe size={15} color="var(--primary)" />
              <select
                className="select"
                style={{ padding: "7px 12px", borderRadius: 999, fontSize: 13 }}
                aria-label="Select country and currency"
                value={countryCode}
                onChange={(e) => setCountry(e.target.value)}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} — {c.currency} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            <Link to="/" className="nav-link" onClick={() => setMobileOpen(false)}>
              Home
            </Link>
            <Link to="/products" className="nav-link" onClick={() => setMobileOpen(false)}>
              Shop Products
            </Link>
            <Link to="/restaurants" className="nav-link" onClick={() => setMobileOpen(false)}>
              Restaurants &amp; Food
            </Link>
            <Link to="/cart" className="nav-link" onClick={() => setMobileOpen(false)}>
              My Cart ({cart.item_count || 0})
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="nav-link" onClick={() => setMobileOpen(false)}>
                  My Account &amp; Orders
                </Link>
                {isAdminAuthenticated && (
                  <Link to="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
                    <span className="row" style={{ gap: 6 }}>
                      <ShieldCheck size={15} /> Admin Dashboard
                    </span>
                  </Link>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ marginTop: 6, justifyContent: "flex-start" }}
                  onClick={handleLogout}
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </>
            ) : (
              <div className="row" style={{ marginTop: 8 }}>
                <Link
                  to="/login"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => setMobileOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => setMobileOpen(false)}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
