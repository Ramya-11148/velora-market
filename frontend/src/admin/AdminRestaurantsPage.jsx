import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { adminAPI, extractErrorMessage, resolveImageUrl } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";

const EMPTY_REST = {
  name: "",
  cuisine_type: "",
  description: "",
  location: "",
  address: "",
  phone: "",
  email: "",
  opening_time: "11:00",
  closing_time: "23:00",
  delivery_fee: "2.49",
  estimated_delivery_minutes: "30",
  is_open: true,
  is_popular: false,
  is_available: true,
};

export function AdminRestaurantsPage() {
  const { showToast } = useToast();
  const { formatPrice } = useCurrency();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_REST);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.listRestaurants();
      setRestaurants(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_REST);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      name: r.name,
      cuisine_type: r.cuisine_type,
      description: r.description,
      location: r.location,
      address: r.address || "",
      phone: r.phone || "",
      email: r.email || "",
      opening_time: r.opening_time?.slice(0, 5) || "11:00",
      closing_time: r.closing_time?.slice(0, 5) || "23:00",
      delivery_fee: r.delivery_fee,
      estimated_delivery_minutes: String(r.estimated_delivery_minutes),
      is_open: Boolean(r.is_open),
      is_popular: Boolean(r.is_popular),
      is_available: Boolean(r.is_available),
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (imageFile) fd.append("image", imageFile);

      if (editing) {
        await adminAPI.updateRestaurant(editing.id, fd);
        showToast("Restaurant updated.", "success");
      } else {
        await adminAPI.createRestaurant(fd);
        showToast("Restaurant added.", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleOpen = async (r) => {
    try {
      await adminAPI.updateRestaurant(r.id, { is_open: !r.is_open });
      showToast(`${r.name} is now ${!r.is_open ? "Open" : "Closed"}.`, "info");
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDelete = async (r) => {
    if (!window.confirm(`Delete restaurant "${r.name}" and its menu items?`)) return;
    try {
      await adminAPI.deleteRestaurant(r.id);
      showToast("Restaurant deleted.", "info");
      await load();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="row-between">
        <div>
          <h1 className="font-display" style={{ fontSize: 30 }}>
            Restaurant Management
          </h1>
          <p className="secondary text-sm">Manage partner restaurants, hours, imagery, and open/closed status.</p>
        </div>
        <button type="button" className="btn btn-accent btn-sm" onClick={openCreate}>
          <Plus size={15} /> Add Restaurant
        </button>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Restaurant</th>
              <th>Cuisine</th>
              <th>Location</th>
              <th>Hours</th>
              <th>Delivery</th>
              <th>Menu</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="muted">
                  Loading restaurants...
                </td>
              </tr>
            ) : (
              restaurants.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                      {r.image ? (
                        <img
                          src={resolveImageUrl(r.image)}
                          alt={r.name}
                          style={{ width: 46, height: 38, borderRadius: 8, objectFit: "cover" }}
                        />
                      ) : (
                        <div style={{ width: 46, height: 38, borderRadius: 8, background: "var(--surface)" }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 700 }}>{r.name}</div>
                        <div className="muted text-xs">{r.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td>{r.cuisine_type}</td>
                  <td className="secondary text-sm">{r.location}</td>
                  <td className="text-sm">
                    {r.opening_time?.slice(0, 5)}–{r.closing_time?.slice(0, 5)}
                  </td>
                  <td className="text-sm">
                    {formatPrice(r.delivery_fee)} · {r.estimated_delivery_minutes}m
                  </td>
                  <td>{r.menu_count} dishes</td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${r.is_open ? "badge-success" : "badge-danger"}`}
                      style={{ border: "none", cursor: "pointer" }}
                      onClick={() => toggleOpen(r)}
                    >
                      {r.is_open ? "Open" : "Closed"}
                    </button>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="icon-btn" onClick={() => openEdit(r)}>
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: "var(--danger)" }}
                        onClick={() => handleDelete(r)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h2 style={{ fontSize: 21 }}>{editing ? "Edit Restaurant" : "Add Restaurant"}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} className="form-grid">
              <div className="form-field">
                <label className="form-label">Name *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Cuisine Type *</label>
                <input
                  className="input"
                  value={form.cuisine_type}
                  onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })}
                  required
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Description *</label>
                <textarea
                  className="textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Location *</label>
                <input
                  className="input"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Phone</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Full Address</label>
                <input
                  className="input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Opening Time</label>
                <input
                  type="time"
                  className="input"
                  value={form.opening_time}
                  onChange={(e) => setForm({ ...form, opening_time: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Closing Time</label>
                <input
                  type="time"
                  className="input"
                  value={form.closing_time}
                  onChange={(e) => setForm({ ...form, closing_time: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Delivery Fee (Base USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={form.delivery_fee}
                  onChange={(e) => setForm({ ...form, delivery_fee: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">ETA (minutes)</label>
                <input
                  type="number"
                  min="5"
                  className="input"
                  value={form.estimated_delivery_minutes}
                  onChange={(e) => setForm({ ...form, estimated_delivery_minutes: e.target.value })}
                />
              </div>
              <div className="form-field full">
                <label className="form-label">Restaurant Image</label>
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-field full row" style={{ gap: 20 }}>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_open}
                    onChange={(e) => setForm({ ...form, is_open: e.target.checked })}
                  />
                  Open Now
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_popular}
                    onChange={(e) => setForm({ ...form, is_popular: e.target.checked })}
                  />
                  Popular
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                  />
                  Visible on Storefront
                </label>
              </div>
              <div className="form-field full row" style={{ justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-accent" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Save Changes" : "Add Restaurant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
