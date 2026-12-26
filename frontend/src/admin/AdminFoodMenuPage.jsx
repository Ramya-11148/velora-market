import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, FolderPlus } from "lucide-react";
import { adminAPI, extractErrorMessage, resolveImageUrl } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";

const EMPTY_FOOD = {
  restaurant: "",
  category: "",
  name: "",
  description: "",
  price: "",
  discount_price: "",
  prep_time_minutes: "20",
  is_veg: true,
  is_spicy: false,
  is_recommended: false,
  is_available: true,
};

export function AdminFoodMenuPage() {
  const { showToast } = useToast();
  const { formatPrice } = useCurrency();
  const [items, setItems] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterRest, setFilterRest] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FOOD);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showCatModal, setShowCatModal] = useState(false);
  const [catName, setCatName] = useState("");

  const loadAll = async (restId = filterRest) => {
    setLoading(true);
    try {
      const [foodRes, restRes, catRes] = await Promise.all([
        adminAPI.listFoodItems({ restaurant: restId || undefined, page_size: 100 }),
        adminAPI.listRestaurants(),
        adminAPI.listFoodCategories(),
      ]);
      setItems(foodRes.data.results || foodRes.data || []);
      setRestaurants(restRes.data || []);
      setCategories(catRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FOOD,
      restaurant: filterRest || restaurants[0]?.id || "",
      category: categories[0]?.id || "",
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      restaurant: item.restaurant,
      category: item.category,
      name: item.name,
      description: item.description,
      price: item.price,
      discount_price: item.discount_price || "",
      prep_time_minutes: String(item.prep_time_minutes),
      is_veg: Boolean(item.is_veg),
      is_spicy: Boolean(item.is_spicy),
      is_recommended: Boolean(item.is_recommended),
      is_available: Boolean(item.is_available),
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === "discount_price" && (v === "" || v === null)) return;
        fd.append(k, v);
      });
      if (imageFile) fd.append("image", imageFile);

      if (editing) {
        await adminAPI.updateFoodItem(editing.id, fd);
        showToast("Food item updated.", "success");
      } else {
        await adminAPI.createFoodItem(fd);
        showToast("Food item added.", "success");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailable = async (item) => {
    try {
      await adminAPI.updateFoodItem(item.id, { is_available: !item.is_available });
      showToast(`${item.name} availability updated.`, "info");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await adminAPI.deleteFoodItem(item.id);
      showToast("Food item deleted.", "info");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleAddCat = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createFoodCategory({ name: catName.trim() });
      setCatName("");
      showToast("Food category added.", "success");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="row-between">
        <div>
          <h1 className="font-display" style={{ fontSize: 30 }}>
            Food Menu Management
          </h1>
          <p className="secondary text-sm">Manage dishes, prices, food categories, images, and availability.</p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCatModal(true)}>
            <FolderPlus size={15} /> Food Categories
          </button>
          <button type="button" className="btn btn-accent btn-sm" onClick={openCreate}>
            <Plus size={15} /> Add Food Item
          </button>
        </div>
      </div>

      <div className="row" style={{ gap: 10 }}>
        <select
          className="select"
          style={{ maxWidth: 280 }}
          value={filterRest}
          onChange={(e) => {
            setFilterRest(e.target.value);
            loadAll(e.target.value);
          }}
        >
          <option value="">All Restaurants</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Dish</th>
              <th>Restaurant</th>
              <th>Category</th>
              <th>Price</th>
              <th>Type</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="muted">
                  Loading menu items...
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                      {item.image ? (
                        <img
                          src={resolveImageUrl(item.image)}
                          alt={item.name}
                          style={{ width: 46, height: 38, borderRadius: 8, objectFit: "cover" }}
                        />
                      ) : (
                        <div style={{ width: 46, height: 38, borderRadius: 8, background: "var(--surface)" }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 700 }}>{item.name}</div>
                        <div className="muted text-xs">{item.prep_time_minutes} min prep</div>
                      </div>
                    </div>
                  </td>
                  <td>{item.restaurant_name}</td>
                  <td>{item.category_name}</td>
                  <td>
                    <strong>{formatPrice(item.effective_price)}</strong>
                  </td>
                  <td>
                    <span className="row" style={{ gap: 6 }}>
                      <span className={`diet-dot ${item.is_veg ? "" : "non-veg"}`} />
                      {item.is_veg ? "Veg" : "Non-Veg"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${item.is_available ? "badge-success" : "badge-danger"}`}
                      style={{ border: "none", cursor: "pointer" }}
                      onClick={() => toggleAvailable(item)}
                    >
                      {item.is_available ? "Available" : "Unavailable"}
                    </button>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="icon-btn" onClick={() => openEdit(item)}>
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: "var(--danger)" }}
                        onClick={() => handleDelete(item)}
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
              <h2 style={{ fontSize: 21 }}>{editing ? "Edit Food Item" : "Add Food Item"}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} className="form-grid">
              <div className="form-field">
                <label className="form-label">Restaurant *</label>
                <select
                  className="select"
                  value={form.restaurant}
                  onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
                  required
                >
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Food Category *</label>
                <select
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field full">
                <label className="form-label">Dish Name *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Price (Base USD) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Discount Price (Base USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={form.discount_price}
                  onChange={(e) => setForm({ ...form, discount_price: e.target.value })}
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
              <div className="form-field full">
                <label className="form-label">Food Image</label>
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-field full row" style={{ gap: 18 }}>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_veg}
                    onChange={(e) => setForm({ ...form, is_veg: e.target.checked })}
                  />
                  Vegetarian
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_spicy}
                    onChange={(e) => setForm({ ...form, is_spicy: e.target.checked })}
                  />
                  Spicy
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_recommended}
                    onChange={(e) => setForm({ ...form, is_recommended: e.target.checked })}
                  />
                  Chef's Pick
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                  />
                  Available
                </label>
              </div>
              <div className="form-field full row" style={{ justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-accent" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Save Changes" : "Add Dish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCatModal && (
        <div className="modal-backdrop">
          <div className="modal narrow">
            <div className="modal-header">
              <h2 style={{ fontSize: 20 }}>Food Categories</h2>
              <button type="button" className="icon-btn" onClick={() => setShowCatModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddCat} className="row" style={{ marginBottom: 16, flexWrap: "nowrap" }}>
              <input
                className="input"
                placeholder="New food category..."
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-accent btn-sm">
                Add
              </button>
            </form>
            <div className="stack" style={{ gap: 8 }}>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="row-between"
                  style={{ padding: "8px 12px", borderRadius: 10, background: "var(--surface)" }}
                >
                  <span style={{ fontWeight: 600 }}>
                    {cat.name} <span className="muted text-xs">({cat.item_count} dishes)</span>
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 30, height: 30, color: "var(--danger)", borderColor: "transparent" }}
                    onClick={async () => {
                      try {
                        await adminAPI.deleteFoodCategory(cat.id);
                        showToast("Deleted.", "info");
                        await loadAll();
                      } catch (err) {
                        showToast(extractErrorMessage(err), "error");
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
