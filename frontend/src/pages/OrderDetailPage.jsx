import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Phone, User } from "lucide-react";
import { extractErrorMessage, orderAPI } from "../services/api";
import { useToast } from "../context/ToastContext";
import { useCurrency } from "../context/CurrencyContext";
import { StatusBadge } from "../components/StatusBadge";
import { OrderStatusTimeline } from "../components/OrderStatusTimeline";
import { PageLoader } from "../components/LoadingSkeleton";

export function OrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { formatOrderTotal, formatOrderItemAmount } = useCurrency();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    orderAPI
      .get(id)
      .then((res) => setOrder(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setCancelling(true);
    try {
      const res = await orderAPI.cancel(order.id);
      setOrder(res.data.order);
      showToast("Order cancelled.", "info");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader label="Loading order details..." />;
  if (!order) {
    return (
      <section className="section">
        <div className="container">
          <div className="alert alert-error">Order not found.</div>
        </div>
      </section>
    );
  }

  const canCancel = order.status === "Pending" || order.status === "Confirmed";

  return (
    <section className="section-tight">
      <div className="container" style={{ maxWidth: 920 }}>
        <Link
          to="/dashboard?tab=orders"
          className="row text-sm secondary"
          style={{ marginBottom: 20, width: "fit-content", fontWeight: 600 }}
        >
          <ArrowLeft size={15} /> Back to My Orders
        </Link>

        <div className="panel stack" style={{ gap: 20, marginBottom: 22 }}>
          <div className="row-between">
            <div>
              <div className="muted text-xs">Order Number</div>
              <h1 style={{ fontSize: 28 }}>{order.order_number}</h1>
              <div className="secondary text-sm">
                Placed {new Date(order.created_at).toLocaleString()}
              </div>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <StatusBadge status={order.status} />
              {canCancel && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={cancelling}
                  onClick={handleCancel}
                >
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              )}
            </div>
          </div>

          <OrderStatusTimeline status={order.status} />
        </div>

        <div className="split-layout">
          <div className="panel">
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>Items ({order.item_count})</h2>
            {order.items.map((item) => (
              <div
                key={item.id}
                className="row-between"
                style={{ padding: "12px 0", borderBottom: "1px solid var(--border)" }}
              >
                <div>
                  <div className="row" style={{ gap: 8, marginBottom: 2 }}>
                    <span
                      className={`badge ${
                        item.item_type === "product" ? "badge-primary" : "badge-accent"
                      }`}
                    >
                      {item.item_type === "product" ? "Product" : "Food"}
                    </span>
                    <strong>{item.item_name}</strong>
                  </div>
                  <div className="muted text-xs">
                    {item.item_subtitle} · {item.quantity} × {formatOrderItemAmount(item, order, "display_unit_price", "unit_price")}
                  </div>
                </div>
                <strong>{formatOrderItemAmount(item, order, "display_line_total", "line_total")}</strong>
              </div>
            ))}
            <div className="summary-row" style={{ marginTop: 10 }}>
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
          </div>

          <div className="panel stack" style={{ gap: 14 }}>
            <h2 style={{ fontSize: 19 }}>Delivery Details</h2>
            <div className="row text-sm" style={{ gap: 8 }}>
              <User size={16} color="var(--primary)" />
              <strong>{order.customer_name}</strong>
            </div>
            <div className="row text-sm" style={{ gap: 8 }}>
              <Phone size={16} color="var(--primary)" />
              <span>{order.phone_number}</span>
            </div>
            <div className="row text-sm" style={{ gap: 8, alignItems: "flex-start" }}>
              <MapPin size={16} color="var(--primary)" style={{ marginTop: 2, flexShrink: 0 }} />
              <span>{order.delivery_address}</span>
            </div>
            {order.order_notes && (
              <div className="alert alert-info text-xs">
                <strong>Notes:</strong> {order.order_notes}
              </div>
            )}
            <div className="muted text-xs">
              Payment Method: <strong>{order.payment_method}</strong>
            </div>
            {order.currency_code && (
              <div className="muted text-xs">
                Order Currency: <strong>{order.currency_code}</strong>{" "}
                {order.exchange_rate_used && order.currency_code !== "USD" && (
                  <span>(1 USD = {order.exchange_rate_used} {order.currency_code})</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
