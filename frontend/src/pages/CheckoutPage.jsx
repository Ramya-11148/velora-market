import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Wallet } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";
import { authAPI, extractErrorMessage, orderAPI } from "../services/api";

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchCart } = useCart();
  const { showToast } = useToast();
  const { formatPrice, countryCode, currency } = useCurrency();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({
    customer_name: user?.full_name || "",
    phone_number: user?.phone_number || "",
    delivery_address: user?.address || "",
    order_notes: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authAPI
      .listAddresses()
      .then((res) => {
        const list = res.data.results || res.data || [];
        setAddresses(list);
      })
      .catch(() => {});
  }, []);

  if (!cart.items || cart.items.length === 0) {
    return (
      <section className="section">
        <div className="container">
          <div className="alert alert-warning" style={{ marginBottom: 16 }}>
            Your cart is empty. Add items before checking out.
          </div>
          <Link to="/products" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      </section>
    );
  }

  const applySavedAddress = (addr) => {
    const full = [addr.street_address, addr.city, addr.state, addr.postal_code, addr.country]
      .filter(Boolean)
      .join(", ");
    setForm((prev) => ({
      ...prev,
      customer_name: addr.recipient_name || prev.customer_name,
      phone_number: addr.phone_number || prev.phone_number,
      delivery_address: full,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.customer_name.trim() || !form.phone_number.trim() || !form.delivery_address.trim()) {
      setError("Please complete all required delivery details.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await orderAPI.place({
        ...form,
        country_code: countryCode,
        currency_code: currency,
      });
      await fetchCart();
      showToast("Order placed successfully!", "success");
      navigate(`/order-confirmation/${res.data.order.id}`, {
        state: { order: res.data.order },
      });
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to place order. Please review your cart."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <div className="section-eyebrow">Final Step</div>
            <h1 className="section-title">Checkout</h1>
            <p className="section-subtitle">
              All totals and stock are re-verified securely on our server before saving your order.
            </p>
          </div>
        </div>

        <div className="split-layout">
          <form onSubmit={handleSubmit} className="panel stack" style={{ gap: 20 }}>
            <h2 style={{ fontSize: 20 }}>Delivery Information</h2>

            {error && (
              <div className="alert alert-error">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {addresses.length > 0 && (
              <div>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  Saved Addresses
                </div>
                <div className="chip-row">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      className="chip"
                      onClick={() => applySavedAddress(addr)}
                    >
                      Use {addr.label} ({addr.city || addr.street_address.slice(0, 18)})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="chk-name">
                  Customer Name *
                </label>
                <input
                  id="chk-name"
                  className="input"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="chk-phone">
                  Phone Number *
                </label>
                <input
                  id="chk-phone"
                  className="input"
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  required
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="chk-address">
                  Delivery Address *
                </label>
                <textarea
                  id="chk-address"
                  className="textarea"
                  placeholder="House/Flat, Street, Landmark, City, PIN Code"
                  value={form.delivery_address}
                  onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                  required
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="chk-notes">
                  Order Notes (Optional)
                </label>
                <textarea
                  id="chk-notes"
                  className="textarea"
                  style={{ minHeight: 72 }}
                  placeholder="Delivery instructions, extra cutlery, gate code, etc."
                  value={form.order_notes}
                  onChange={(e) => setForm({ ...form, order_notes: e.target.value })}
                />
              </div>
            </div>

            <div
              className="panel"
              style={{
                background: "var(--primary-soft)",
                borderColor: "#b9dfd0",
                padding: 18,
              }}
            >
              <div className="row" style={{ gap: 10 }}>
                <Wallet size={20} color="var(--primary)" />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--primary-ink)" }}>
                    Cash on Delivery / Pay at Delivery
                  </div>
                  <div className="text-xs" style={{ color: "var(--primary-ink)" }}>
                    No online payment required. Pay conveniently when your order arrives.
                  </div>
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              <CheckCircle2 size={18} />
              {submitting ? "Placing Order..." : `Place Order · ${formatPrice(cart.total_amount)}`}
            </button>
          </form>

          <aside className="panel summary-card">
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>Order Summary</h2>
            <div className="stack" style={{ gap: 10, marginBottom: 14 }}>
              {cart.items.map((item) => (
                <div key={item.id} className="row-between text-sm">
                  <span style={{ flex: 1 }}>
                    <strong>{item.quantity}×</strong> {item.name}
                    <div className="muted text-xs">
                      {item.item_type === "product" ? "Product" : item.restaurant_name}
                    </div>
                  </span>
                  <span style={{ fontWeight: 700 }}>{formatPrice(item.line_total)}</span>
                </div>
              ))}
            </div>
            <div className="summary-row" style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
              <span>Subtotal</span>
              <strong>{formatPrice(cart.subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <strong>
                {Number(cart.delivery_fee) === 0 ? "FREE" : formatPrice(cart.delivery_fee)}
              </strong>
            </div>
            <div className="summary-row total">
              <span>Total Payable</span>
              <span>{formatPrice(cart.total_amount)}</span>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
