import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Package,
  Store,
  UtensilsCrossed,
  ClipboardList,
  DollarSign,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { adminAPI } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";
import { StatusBadge } from "../components/StatusBadge";
import { PageLoader } from "../components/LoadingSkeleton";

export function AdminDashboardPage() {
  const { formatPrice, formatOrderTotal } = useCurrency();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI
      .getStats()
      .then((res) => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader label="Loading admin statistics..." />;

  const cards = [
    { label: "Total Revenue", value: formatPrice(stats?.total_revenue), icon: DollarSign, bg: "#f3efff", color: "#6d28d9" },
    { label: "Total Orders", value: stats?.total_orders ?? 0, icon: ClipboardList, bg: "#eff6ff", color: "#2563eb" },
    { label: "Total Users", value: stats?.total_users ?? 0, icon: Users, bg: "#eef2ff", color: "#4f46e5" },
    { label: "Products", value: stats?.total_products ?? 0, icon: Package, bg: "#fef4e6", color: "#b45309" },
    { label: "Restaurants", value: stats?.total_restaurants ?? 0, icon: Store, bg: "#eff6ff", color: "#1d4ed8" },
    { label: "Food Items", value: stats?.total_food_items ?? 0, icon: UtensilsCrossed, bg: "#f5f3ff", color: "#7c3aed" },
  ];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="row-between">
        <div>
          <h1 className="font-display" style={{ fontSize: 30 }}>
            Dashboard Overview
          </h1>
          <p className="secondary text-sm">Live statistics queried directly from the database.</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/admin/products" className="btn btn-primary btn-sm">
            Manage Products
          </Link>
          <Link to="/admin/orders" className="btn btn-outline btn-sm">
            Manage Orders
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="stat-card">
              <div>
                <div className="stat-label">{c.label}</div>
                <div className="stat-value">{c.value}</div>
              </div>
              <div className="stat-icon" style={{ background: c.bg, color: c.color }}>
                <Icon size={22} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel">
        <h2 style={{ fontSize: 18, marginBottom: 14 }}>Orders by Status</h2>
        <div className="row" style={{ gap: 12 }}>
          {Object.entries(stats?.orders_by_status || {}).map(([status, count]) => (
            <div
              key={status}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                background: "var(--surface)",
                border: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              <StatusBadge status={status} />
              <strong style={{ fontSize: 16 }}>{count}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="panel">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: 18 }}>Recent Orders</h2>
            <Link to="/admin/orders" className="section-link">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap" style={{ border: "none" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.recent_orders || []).map((o) => (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 700 }}>{o.order_number}</td>
                    <td>{o.customer_name}</td>
                    <td style={{ fontWeight: 700 }}>{formatOrderTotal(o)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <h2 className="row" style={{ fontSize: 18, gap: 8 }}>
              <AlertTriangle size={18} color="var(--warning)" /> Low Stock Alerts
            </h2>
            <Link to="/admin/products" className="section-link">
              Restock <ArrowRight size={14} />
            </Link>
          </div>
          {(stats?.low_stock_products || []).length === 0 ? (
            <p className="secondary text-sm">All products have healthy inventory levels.</p>
          ) : (
            <div className="table-wrap" style={{ border: "none" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.low_stock_products.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td className="secondary">{p.category_name}</td>
                      <td>
                        <span className={`badge ${p.stock === 0 ? "badge-danger" : "badge-warning"}`}>
                          {p.stock} left
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
