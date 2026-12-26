import { useEffect, useState } from "react";
import { Search, Eye, X } from "lucide-react";
import { adminAPI, extractErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";
import { StatusBadge } from "../components/StatusBadge";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const { formatOrderTotal, formatOrderItemAmount } = useCurrency();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    date_from: "",
    date_to: "",
  });
  const [selected, setSelected] = useState(null);

  const load = async (f = filters) => {
    setLoading(true);
    try {
      const res = await adminAPI.listOrders(f);
      setOrders(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStatus = async (orderId, nextStatus) => {
    try {
      const res = await adminAPI.updateOrderStatus(orderId, nextStatus);
      showToast(`Status updated to ${nextStatus}.`, "success");
      setSelected((prev) => (prev && prev.id === orderId ? res.data.order : prev));
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <h1 className="font-display" style={{ fontSize: 30 }}>
          Order Management
        </h1>
        <p className="secondary text-sm">Search, filter by date or status, inspect items, and update fulfillment status.</p>
      </div>

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          load(filters);
        }}
        style={{ background: "#fff" }}
      >
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Search size={16} className="nav-search-icon" />
          <input
            className="input"
            style={{ paddingLeft: 40 }}
            placeholder="Order ID, customer, email..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <select
          className="select"
          style={{ width: "auto" }}
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          style={{ width: "auto" }}
          value={filters.date_from}
          onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
        />
        <input
          type="date"
          className="input"
          style={{ width: "auto" }}
          value={filters.date_to}
          onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Apply
        </button>
      </form>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Date</th>
              <th>Total</th>
              <th>Status</th>
              <th>Update</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="muted">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="muted">
                  No orders matched your filters.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 700 }}>{o.order_number}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                    <div className="muted text-xs">{o.user_email}</div>
                  </td>
                  <td style={{ textTransform: "capitalize" }}>{o.order_type}</td>
                  <td className="text-xs">{new Date(o.created_at).toLocaleDateString()}</td>
                  <td style={{ fontWeight: 700 }}>{formatOrderTotal(o)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ padding: "6px 10px", fontSize: 12.5, width: "auto" }}
                      value={o.status}
                      onChange={(e) => updateStatus(o.id, e.target.value)}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button type="button" className="icon-btn" onClick={() => setSelected(o)}>
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: 22 }}>{selected.order_number}</h2>
                <div className="muted text-xs">{new Date(selected.created_at).toLocaleString()}</div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelected(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="stack" style={{ gap: 14 }}>
              <div className="row" style={{ gap: 10 }}>
                <StatusBadge status={selected.status} />
                <span className="badge badge-neutral">{selected.payment_method}</span>
              </div>
              <div className="panel" style={{ background: "var(--surface)", padding: 16 }}>
                <div style={{ fontWeight: 700 }}>{selected.customer_name}</div>
                <div className="text-sm secondary">{selected.phone_number}</div>
                <div className="text-sm secondary">{selected.delivery_address}</div>
                {selected.order_notes && (
                  <div className="text-xs muted" style={{ marginTop: 6 }}>
                    Notes: {selected.order_notes}
                  </div>
                )}
              </div>
              <div>
                {selected.items.map((item) => (
                  <div
                    key={item.id}
                    className="row-between"
                    style={{ padding: "8px 0", borderBottom: "1px solid var(--border)" }}
                  >
                    <span>
                      <strong>{item.quantity}×</strong> {item.item_name}{" "}
                      <span className="muted text-xs">({item.item_subtitle})</span>
                    </span>
                    <strong>{formatOrderItemAmount(item, selected, "display_line_total", "line_total")}</strong>
                  </div>
                ))}
                <div className="summary-row total">
                  <span>Total Amount ({selected.order_currency || selected.currency_code || "USD"})</span>
                  <span>{formatOrderTotal(selected)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
