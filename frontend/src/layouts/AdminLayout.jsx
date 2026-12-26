import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Store,
  UtensilsCrossed,
  ClipboardList,
  Users,
  ArrowLeft,
  LogOut,
} from "lucide-react";
import { useAdminAuth } from "../context/AdminAuthContext";

export function AdminLayout() {
  const { adminUser, adminLogout } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await adminLogout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link
          to="/admin"
          className="brand-mark"
          style={{ color: "#fff", padding: "0 10px", marginBottom: 28 }}
        >
          <span className="brand-dot">V</span>
          <span>
            Velora <span style={{ fontSize: 12, opacity: 0.65, fontFamily: "var(--font-sans)" }}>Admin</span>
          </span>
        </Link>

        <nav style={{ flex: 1 }}>
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
          >
            <LayoutDashboard size={17} /> Dashboard
          </NavLink>
          <NavLink
            to="/admin/products"
            className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
          >
            <Package size={17} /> Products
          </NavLink>
          <NavLink
            to="/admin/restaurants"
            className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
          >
            <Store size={17} /> Restaurants
          </NavLink>
          <NavLink
            to="/admin/food-menu"
            className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
          >
            <UtensilsCrossed size={17} /> Food Menu
          </NavLink>
          <NavLink
            to="/admin/orders"
            className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
          >
            <ClipboardList size={17} /> Orders
          </NavLink>
          <NavLink
            to="/admin/users"
            className={({ isActive }) => `admin-nav-link ${isActive ? "active" : ""}`}
          >
            <Users size={17} /> Users
          </NavLink>
        </nav>

        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: 16,
            marginTop: 16,
          }}
        >
          <div style={{ padding: "0 12px 12px", fontSize: 13 }}>
            <div style={{ color: "#fff", fontWeight: 700 }}>{adminUser?.full_name || "Administrator"}</div>
            <div style={{ color: "#8f969e", fontSize: 12 }}>{adminUser?.email}</div>
          </div>
          <Link to="/" className="admin-nav-link">
            <ArrowLeft size={16} /> View Storefront
          </Link>
          <button
            type="button"
            className="admin-nav-link"
            style={{ width: "100%", border: "none", background: "transparent", textAlign: "left" }}
            onClick={handleLogout}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
