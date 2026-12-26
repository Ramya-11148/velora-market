import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, X, FolderPlus } from "lucide-react";
import { adminAPI, extractErrorMessage, resolveImageUrl } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";

const EMPTY_PRODUCT = {
  name: "",
  category: "",
  brand: "",
  sku: "",
  description: "",
  price: "",
  discount_price: "",
  stock: "10",
  is_featured: false,
  is_trending: false,
  is_available: true,
};

export function AdminProductsPage() {
  const { showToast } = useToast();
  const { formatPrice } = useCurrency();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [catName, setCatName] = useState("");
  const [showCatModal, setShowCatModal] = useState(false);

  const loadAll = async (q = search) => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        adminAPI.listProducts({ search: q, page_size: 100 }),
        adminAPI.listProductCategories(),
      ]);
      setProducts(prodRes.data.results || prodRes.data || []);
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
    setForm({ ...EMPTY_PRODUCT, category: categories[0]?.id || "" });
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      category: p.category,
      brand: p.brand || "",
      sku: p.sku || "",
      description: p.description,
      price: p.price,
      discount_price: p.discount_price || "",
      stock: String(p.stock),
      is_featured: Boolean(p.is_featured),
      is_trending: Boolean(p.is_trending),
      is_available: Boolean(p.is_available),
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
        if (k === "sku" && v === "") return;
        fd.append(k, v);
      });
      if (imageFile) fd.append("image", imageFile);

      if (editing) {
        await adminAPI.updateProduct(editing.id, fd);
        showToast("Product updated.", "success");
      } else {
        await adminAPI.createProduct(fd);
        showToast("Product created.", "success");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailable = async (p) => {
    try {
      await adminAPI.updateProduct(p.id, { is_available: !p.is_available });
      showToast(`${p.name} marked ${!p.is_available ? "available" : "unavailable"}.`, "info");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    try {
      await adminAPI.deleteProduct(p.id);
      showToast("Product deleted.", "info");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await adminAPI.createProductCategory({ name: catName.trim() });
      setCatName("");
      showToast("Category added.", "success");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await adminAPI.deleteProductCategory(cat.id);
      showToast("Category deleted.", "info");
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, "Cannot delete category that still has products."), "error");
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="row-between">
        <div>
          <h1 className="font-display" style={{ fontSize: 30 }}>
            Product Management
          </h1>
          <p className="secondary text-sm">Add, edit, upload images, adjust stock, discounts, and categories.</p>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCatModal(true)}>
            <FolderPlus size={15} /> Categories ({categories.length})
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={15} /> Add Product
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadAll(search);
        }}
        className="row"
        style={{ gap: 10 }}
      >
        <div style={{ position: "relative", maxWidth: 360, flex: 1 }}>
          <Search size={16} className="nav-search-icon" />
          <input
            className="input"
            style={{ paddingLeft: 40, borderRadius: 999 }}
            placeholder="Search name, brand, SKU..."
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
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Flags</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="muted">
                  Loading products...
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                      {p.image ? (
                        <img
                          src={resolveImageUrl(p.image)}
                          alt={p.name}
                          style={{ width: 46, height: 38, borderRadius: 8, objectFit: "cover" }}
                        />
                      ) : (
                        <div style={{ width: 46, height: 38, borderRadius: 8, background: "var(--surface)" }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 700 }}>{p.name}</div>
                        <div className="muted text-xs">
                          {p.brand || "—"} · {p.sku || "No SKU"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category_name}</td>
                  <td>
                    <strong>{formatPrice(p.effective_price)}</strong>
                    {p.discount_price && (
                      <div className="muted text-xs" style={{ textDecoration: "line-through" }}>
                        {formatPrice(p.price)}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${p.stock <= 10 ? "badge-warning" : "badge-neutral"}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      {p.is_featured && <span className="badge badge-primary">Featured</span>}
                      {p.is_trending && <span className="badge badge-info">Trending</span>}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${p.is_available ? "badge-success" : "badge-danger"}`}
                      style={{ border: "none", cursor: "pointer" }}
                      onClick={() => toggleAvailable(p)}
                    >
                      {p.is_available ? "Active" : "Hidden"}
                    </button>
                  </td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <button type="button" className="icon-btn" onClick={() => openEdit(p)} title="Edit">
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: "var(--danger)" }}
                        onClick={() => handleDelete(p)}
                        title="Delete"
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

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h2 style={{ fontSize: 21 }}>{editing ? "Edit Product" : "Add Product"}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} className="form-grid">
              <div className="form-field full">
                <label className="form-label">Product Name *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">Category *</label>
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
              <div className="form-field">
                <label className="form-label">Brand</label>
                <input
                  className="input"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label className="form-label">Regular Price (Base USD) *</label>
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
                  placeholder="Optional"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label">SKU (Unique)</label>
                <input
                  className="input"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="Optional"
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
                <label className="form-label">Product Image</label>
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
                    checked={form.is_available}
                    onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                  />
                  Available
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  />
                  Featured
                </label>
                <label className="row text-sm" style={{ gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.is_trending}
                    onChange={(e) => setForm({ ...form, is_trending: e.target.checked })}
                  />
                  Trending
                </label>
              </div>
              <div className="form-field full row" style={{ justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Categories Modal */}
      {showCatModal && (
        <div className="modal-backdrop">
          <div className="modal narrow">
            <div className="modal-header">
              <h2 style={{ fontSize: 20 }}>Product Categories</h2>
              <button type="button" className="icon-btn" onClick={() => setShowCatModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddCategory} className="row" style={{ marginBottom: 16, flexWrap: "nowrap" }}>
              <input
                className="input"
                placeholder="New category name..."
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm">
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
                    {cat.name}{" "}
                    <span className="muted text-xs">({cat.product_count} items)</span>
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 30, height: 30, color: "var(--danger)", borderColor: "transparent" }}
                    onClick={() => handleDeleteCategory(cat)}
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
