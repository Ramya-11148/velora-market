import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User,
  ClipboardList,
  MapPin,
  Lock,
  LogOut,
  Plus,
  Trash2,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAdminAuth } from "../context/AdminAuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";
import { authAPI, extractErrorMessage, orderAPI } from "../services/api";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState } from "../components/EmptyState";

export function DashboardPage() {
  const { user, updateUser, logout } = useAuth();
  const { isAdminAuthenticated } = useAdminAuth();
  const { resetLocalCart } = useCart();
  const { showToast } = useToast();
  const { formatOrderTotal } = useCurrency();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "profile";

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    phone_number: user?.phone_number || "",
    address: user?.address || "",
    bio: user?.profile?.bio || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [addrForm, setAddrForm] = useState({
    label: "Home",
    recipient_name: user?.full_name || "",
    phone_number: user?.phone_number || "",
    street_address: "",
    city: "",
    state: "",
    postal_code: "",
    is_default: false,
  });
  const [showAddrForm, setShowAddrForm] = useState(false);

  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  useEffect(() => {
    setProfileForm({
      full_name: user?.full_name || "",
      phone_number: user?.phone_number || "",
      address: user?.address || "",
      bio: user?.profile?.bio || "",
    });
  }, [user]);

  useEffect(() => {
    if (tab === "orders") {
      setLoadingOrders(true);
      orderAPI
        .list()
        .then((res) => setOrders(res.data))
        .finally(() => setLoadingOrders(false));
    } else if (tab === "addresses") {
      authAPI.listAddresses().then((res) => setAddresses(res.data.results || res.data || []));
    }
  }, [tab]);

  const switchTab = (next) => setSearchParams({ tab: next });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authAPI.updateProfile(profileForm);
      updateUser(res.data.user);
      showToast("Profile updated successfully.", "success");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await authAPI.createAddress(addrForm);
      setAddresses((prev) => [res.data, ...prev]);
      setShowAddrForm(false);
      setAddrForm({
        label: "Home",
        recipient_name: user?.full_name || "",
        phone_number: user?.phone_number || "",
        street_address: "",
        city: "",
        state: "",
        postal_code: "",
        is_default: false,
      });
      showToast("Address saved.", "success");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await authAPI.deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast("Address removed.", "info");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await authAPI.changePassword(pwForm);
      setPwForm({ current_password: "", new_password: "", confirm_password: "" });
      showToast("Password updated successfully.", "success");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleLogout = async () => {
    await logout();
    resetLocalCart();
    navigate("/");
  };

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <div className="section-eyebrow">Account Dashboard</div>
            <h1 className="section-title">Hello, {user?.full_name?.split(" ")[0]}</h1>
            <p className="section-subtitle">{user?.email}</p>
          </div>
          {isAdminAuthenticated && (
            <Link to="/admin" className="btn btn-dark btn-sm">
              <ShieldCheck size={15} /> Open Admin Panel
            </Link>
          )}
        </div>

        <div className="dash-shell">
          <aside className="dash-nav">
            <button
              type="button"
              className={`dash-nav-btn ${tab === "profile" ? "active" : ""}`}
              onClick={() => switchTab("profile")}
            >
              <User size={16} /> Profile &amp; Edit
            </button>
            <button
              type="button"
              className={`dash-nav-btn ${tab === "orders" ? "active" : ""}`}
              onClick={() => switchTab("orders")}
            >
              <ClipboardList size={16} /> My Orders
            </button>
            <button
              type="button"
              className={`dash-nav-btn ${tab === "addresses" ? "active" : ""}`}
              onClick={() => switchTab("addresses")}
            >
              <MapPin size={16} /> Saved Addresses
            </button>
            <button
              type="button"
              className={`dash-nav-btn ${tab === "security" ? "active" : ""}`}
              onClick={() => switchTab("security")}
            >
              <Lock size={16} /> Change Password
            </button>
            <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "10px 0" }} />
            <button
              type="button"
              className="dash-nav-btn"
              style={{ color: "var(--danger)" }}
              onClick={handleLogout}
            >
              <LogOut size={16} /> Logout
            </button>
          </aside>

          <div>
            {tab === "profile" && (
              <div className="panel">
                <h2 style={{ fontSize: 22, marginBottom: 18 }}>Profile Information</h2>
                <form onSubmit={handleSaveProfile} className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Full Name</label>
                    <input
                      className="input"
                      value={profileForm.full_name}
                      onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email Address</label>
                    <input className="input" value={user?.email || ""} disabled style={{ background: "var(--surface)" }} />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Phone Number</label>
                    <input
                      className="input"
                      value={profileForm.phone_number}
                      onChange={(e) => setProfileForm({ ...profileForm, phone_number: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Account Role</label>
                    <input
                      className="input"
                      value={user?.role === "admin" ? "Administrator" : "Customer"}
                      disabled
                      style={{ background: "var(--surface)" }}
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Default Delivery Address</label>
                    <textarea
                      className="textarea"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Short Bio (Optional)</label>
                    <input
                      className="input"
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                    />
                  </div>
                  <div className="form-field full">
                    <button type="submit" className="btn btn-primary" disabled={savingProfile} style={{ width: "fit-content" }}>
                      {savingProfile ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {tab === "orders" && (
              <div className="stack">
                <div className="row-between">
                  <h2 style={{ fontSize: 22 }}>Order History ({orders.length})</h2>
                </div>
                {loadingOrders ? (
                  <div className="panel muted">Loading your orders...</div>
                ) : orders.length === 0 ? (
                  <EmptyState
                    icon={ClipboardList}
                    title="You haven't placed any orders yet"
                    description="Start shopping products or order fresh food from a local restaurant."
                    action={
                      <Link to="/products" className="btn btn-primary">
                        Explore Store
                      </Link>
                    }
                  />
                ) : (
                  orders.map((order) => (
                    <div key={order.id} className="panel">
                      <div className="row-between" style={{ marginBottom: 10 }}>
                        <div className="row" style={{ gap: 10 }}>
                          <strong style={{ fontSize: 16 }}>{order.order_number}</strong>
                          <StatusBadge status={order.status} />
                          <span className="badge badge-neutral" style={{ textTransform: "capitalize" }}>
                            {order.order_type}
                          </span>
                        </div>
                        <span style={{ fontSize: 18, fontWeight: 800 }}>
                          {formatOrderTotal(order)}
                        </span>
                      </div>
                      <div className="secondary text-sm" style={{ marginBottom: 12 }}>
                        {new Date(order.created_at).toLocaleString()} · {order.item_count} item(s) ·{" "}
                        {order.payment_method}
                      </div>
                      <div className="row-between">
                        <span className="muted text-xs">
                          Deliver to: {order.delivery_address.slice(0, 72)}
                        </span>
                        <Link to={`/orders/${order.id}`} className="btn btn-outline btn-sm">
                          View Details &amp; Track <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "addresses" && (
              <div className="stack">
                <div className="row-between">
                  <h2 style={{ fontSize: 22 }}>Saved Delivery Addresses</h2>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowAddrForm((v) => !v)}
                  >
                    <Plus size={15} /> Add Address
                  </button>
                </div>

                {showAddrForm && (
                  <form onSubmit={handleAddAddress} className="panel form-grid">
                    <div className="form-field">
                      <label className="form-label">Label</label>
                      <select
                        className="select"
                        value={addrForm.label}
                        onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      >
                        <option value="Home">Home</option>
                        <option value="Work">Work</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Recipient Name</label>
                      <input
                        className="input"
                        value={addrForm.recipient_name}
                        onChange={(e) => setAddrForm({ ...addrForm, recipient_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Phone Number</label>
                      <input
                        className="input"
                        value={addrForm.phone_number}
                        onChange={(e) => setAddrForm({ ...addrForm, phone_number: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">City</label>
                      <input
                        className="input"
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-field full">
                      <label className="form-label">Street Address</label>
                      <textarea
                        className="textarea"
                        style={{ minHeight: 70 }}
                        value={addrForm.street_address}
                        onChange={(e) => setAddrForm({ ...addrForm, street_address: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">State</label>
                      <input
                        className="input"
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Postal Code</label>
                      <input
                        className="input"
                        value={addrForm.postal_code}
                        onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })}
                      />
                    </div>
                    <div className="form-field full row" style={{ justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowAddrForm(false)}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary btn-sm">
                        Save Address
                      </button>
                    </div>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <EmptyState
                    icon={MapPin}
                    title="No saved addresses"
                    description="Add your frequent home or work delivery locations for faster checkout."
                  />
                ) : (
                  <div className="grid-2">
                    {addresses.map((addr) => (
                      <div key={addr.id} className="panel stack" style={{ gap: 8 }}>
                        <div className="row-between">
                          <span className="row" style={{ gap: 8 }}>
                            <strong>{addr.label}</strong>
                            {addr.is_default && <span className="badge badge-primary">Default</span>}
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ color: "var(--danger)", borderColor: "transparent" }}
                            onClick={() => handleDeleteAddress(addr.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <div className="text-sm" style={{ fontWeight: 600 }}>
                          {addr.recipient_name} · {addr.phone_number}
                        </div>
                        <div className="secondary text-sm">
                          {[addr.street_address, addr.city, addr.state, addr.postal_code]
                            .filter(Boolean)
                            .join(", ")}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "security" && (
              <div className="panel" style={{ maxWidth: 520 }}>
                <h2 style={{ fontSize: 22, marginBottom: 18 }}>Change Password</h2>
                <form onSubmit={handleChangePassword} className="stack">
                  <div className="form-field">
                    <label className="form-label">Current Password</label>
                    <input
                      type="password"
                      className="input"
                      value={pwForm.current_password}
                      onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">New Password</label>
                    <input
                      type="password"
                      className="input"
                      minLength={6}
                      value={pwForm.new_password}
                      onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Confirm New Password</label>
                    <input
                      type="password"
                      className="input"
                      minLength={6}
                      value={pwForm.confirm_password}
                      onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: "fit-content" }}>
                    Update Password
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
