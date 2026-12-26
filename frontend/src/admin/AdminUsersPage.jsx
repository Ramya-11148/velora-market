import { useEffect, useState } from "react";
import { Search, Eye, X } from "lucide-react";
import { adminAPI, extractErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";
import { StatusBadge } from "../components/StatusBadge";

export function AdminUsersPage() {
  const { showToast } = useToast();
  const { formatOrderTotal } = useCurrency();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  const load = async (q = search) => {
    setLoading(true);
    try {
      const res = await adminAPI.listUsers({ search: q });
      setUsers(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleActive = async (u) => {
    try {
      await adminAPI.updateUser(u.id, { is_active: !u.is_active });
      showToast(`${u.full_name} ${!u.is_active ? "activated" : "deactivated"}.`, "info");
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const viewUser = async (u) => {
    try {
      const res = await adminAPI.getUser(u.id);
      setDetail(res.data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <h1 className="font-display" style={{ fontSize: 30 }}>
          User Management
        </h1>
        <p className="secondary text-sm">Inspect registered customers, view order history, and activate or deactivate accounts.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
        className="row"
        style={{ gap: 10 }}
      >
        <div style={{ position: "relative", maxWidth: 360, flex: 1 }}>
          <Search size={16} className="nav-search-icon" />
          <input
            className="input"
            style={{ paddingLeft: 40, borderRadius: 999 }}
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-dark btn-sm">
          Search
        </button>
      </form>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>User</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Orders</th>
              <th>Joined</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="muted">
                  Loading users...
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{u.full_name}</div>
                    <div className="muted text-xs">{u.email}</div>
                  </td>
                  <td className="text-sm">{u.phone_number || "—"}</td>
                  <td>
                    <span className={`badge ${u.role === "admin" ? "badge-info" : "badge-neutral"}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>{u.order_count ?? 0}</td>
                  <td className="text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${u.is_active ? "badge-success" : "badge-danger"}`}
                      style={{ border: "none", cursor: "pointer" }}
                      onClick={() => toggleActive(u)}
                    >
                      {u.is_active ? "Active" : "Deactivated"}
                    </button>
                  </td>
                  <td>
                    <button type="button" className="icon-btn" onClick={() => viewUser(u)}>
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: 22 }}>{detail.user.full_name}</h2>
                <div className="muted text-sm">{detail.user.email}</div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setDetail(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="stack" style={{ gap: 14 }}>
              <div className="panel" style={{ background: "var(--surface)", padding: 16 }}>
                <div className="text-sm">
                  <strong>Phone:</strong> {detail.user.phone_number || "—"}
                </div>
                <div className="text-sm">
                  <strong>Address:</strong> {detail.user.address || "—"}
                </div>
                <div className="text-sm">
                  <strong>Status:</strong> {detail.user.is_active ? "Active" : "Deactivated"}
                </div>
              </div>
              <h3 style={{ fontSize: 16 }}>Recent Orders ({detail.orders.length})</h3>
              {detail.orders.length === 0 ? (
                <p className="muted text-sm">No orders placed yet.</p>
              ) : (
                detail.orders.map((o) => (
                  <div
                    key={o.id}
                    className="row-between"
                    style={{ padding: "8px 0", borderBottom: "1px solid var(--border)" }}
                  >
                    <div>
                      <strong>{o.order_number}</strong>
                      <div className="muted text-xs">{new Date(o.created_at).toLocaleString()}</div>
                    </div>
                    <div className="row" style={{ gap: 10 }}>
                      <StatusBadge status={o.status} />
                      <strong>{formatOrderTotal(o)}</strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
