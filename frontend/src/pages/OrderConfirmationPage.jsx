import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, ArrowRight, Package } from "lucide-react";
import { orderAPI } from "../services/api";
import { useCurrency } from "../context/CurrencyContext";
import { StatusBadge } from "../components/StatusBadge";
import { OrderStatusTimeline } from "../components/OrderStatusTimeline";
import { PageLoader } from "../components/LoadingSkeleton";

export function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const { formatOrderTotal, formatOrderItemAmount } = useCurrency();
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (order) return;
    orderAPI
      .get(id)
      .then((res) => setOrder(res.data))
      .finally(() => setLoading(false));
  }, [id, order]);

  if (loading) return <PageLoader label="Loading order confirmation..." />;
  if (!order) {
    return (
      <section className="section">
        <div className="container">
          <div className="alert alert-error">Order not found.</div>
        </div>
      </section>
    );
  }

  return (
    <section className="section-tight">
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="panel" style={{ padding: 36, textAlign: "center", marginBottom: 24 }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: "50%",
              background: "var(--success-soft)",
              color: "var(--success)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            <CheckCircle2 size={36} />
          </div>
          <div className="section-eyebrow" style={{ justifyContent: "center" }}>
            Order Confirmed
          </div>
          <h1 className="font-display" style={{ fontSize: 34, marginBottom: 10 }}>
            Thank you for your order!
          </h1>
          <p className="secondary" style={{ maxWidth: 500, margin: "0 auto 18px" }}>
            We have received your order and saved it to your account. You will pay{" "}
            <strong>{formatOrderTotal(order)}</strong> on delivery.
          </p>
          <div className="row" style={{ justifyContent: "center", gap: 12 }}>
            <span className="badge badge-neutral" style={{ fontSize: 14, padding: "6px 14px" }}>
              Order ID: {order.order_number}
            </span>
            <StatusBadge status={order.status} />
          </div>

          <div style={{ textAlign: "left", marginTop: 22 }}>
            <OrderStatusTimeline status={order.status} />
          </div>
        </div>

        <div className="panel stack" style={{ gap: 18 }}>
          <div className="row-between">
            <h2 className="row" style={{ fontSize: 19, gap: 8 }}>
              <Package size={19} color="var(--primary)" /> Ordered Items
            </h2>
            <span className="muted text-sm">{order.payment_method}</span>
          </div>

          {order.items.map((item) => (
            <div key={item.id} className="row-between" style={{ padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <div>
                <div style={{ fontWeight: 700 }}>
                  {item.quantity}× {item.item_name}
                </div>
                <div className="muted text-xs">
                  {item.item_type === "product" ? "Product" : item.restaurant_name || item.item_subtitle} · {formatOrderItemAmount(item, order, "display_unit_price", "unit_price")} each
                </div>
              </div>
              <strong>{formatOrderItemAmount(item, order, "display_line_total", "line_total")}</strong>
            </div>
          ))}

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>{formatOrderTotal(order, "display_subtotal", "subtotal")}</strong>
          </div>
          <div className="summary-row">
            <span>Delivery Fee</span>
            <strong>{formatOrderTotal(order, "display_delivery_fee", "delivery_fee")}</strong>
          </div>
          <div className="summary-row total">
            <span>Total Amount ({order.order_currency || order.currency_code || "USD"})</span>
            <span>{formatOrderTotal(order)}</span>
          </div>

          <div className="row" style={{ justifyContent: "center", gap: 12, marginTop: 8 }}>
            <Link to="/dashboard?tab=orders" className="btn btn-primary">
              Track in My Orders <ArrowRight size={15} />
            </Link>
            <Link to="/" className="btn btn-outline">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
