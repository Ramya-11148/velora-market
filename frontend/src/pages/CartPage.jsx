import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight, Store, Package } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCurrency } from "../context/CurrencyContext";
import { resolveImageUrl } from "../services/api";
import { EmptyState } from "../components/EmptyState";

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const { cart, updateQuantity, removeItem, clearCart } = useCart();
  const { formatPrice } = useCurrency();

  if (!isAuthenticated) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            icon={ShoppingBag}
            title="Sign in to view your cart"
            description="Your shopping cart is securely synced with your Velora account on the server."
            action={
              <Link to="/login" className="btn btn-primary btn-lg">
                Sign In to Continue
              </Link>
            }
          />
        </div>
      </section>
    );
  }

  const productItems = (cart.items || []).filter((i) => i.item_type === "product");
  const foodItems = (cart.items || []).filter((i) => i.item_type === "food");

  if (!cart.items || cart.items.length === 0) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Add curated products or fresh restaurant dishes to start your order."
            action={
              <div className="row" style={{ justifyContent: "center", gap: 12 }}>
                <Link to="/products" className="btn btn-primary">
                  Browse Products
                </Link>
                <Link to="/restaurants" className="btn btn-accent">
                  Explore Restaurants
                </Link>
              </div>
            }
          />
        </div>
      </section>
    );
  }

  const renderRow = (item) => (
    <div key={item.id} className="cart-item-row">
      {item.image ? (
        <img src={resolveImageUrl(item.image)} alt={item.name} className="cart-thumb" />
      ) : (
        <div className="cart-thumb" />
      )}
      <div>
        <div className="row" style={{ gap: 8, marginBottom: 4 }}>
          <span
            className={`badge ${item.item_type === "product" ? "badge-primary" : "badge-accent"}`}
          >
            {item.item_type === "product" ? "Product" : "Food Item"}
          </span>
          <span className="muted text-xs">{item.subtitle}</span>
        </div>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{item.name}</div>
        <div className="secondary text-sm">
          {formatPrice(item.unit_price)} each
          {item.max_stock != null && (
            <span className="muted text-xs"> · {item.max_stock} in stock</span>
          )}
        </div>
      </div>

      <div className="row" style={{ gap: 14 }}>
        <div className="qty-stepper">
          <button
            type="button"
            onClick={() => updateQuantity(item.id, item.quantity - 1)}
            aria-label="Decrease quantity"
          >
            <Minus size={14} />
          </button>
          <span>{item.quantity}</span>
          <button
            type="button"
            disabled={item.max_stock != null && item.quantity >= item.max_stock}
            onClick={() => updateQuantity(item.id, item.quantity + 1)}
            aria-label="Increase quantity"
          >
            <Plus size={14} />
          </button>
        </div>

        <div style={{ minWidth: 74, textAlign: "right", fontWeight: 800 }}>
          {formatPrice(item.line_total)}
        </div>

        <button
          type="button"
          className="icon-btn"
          style={{ borderColor: "transparent", color: "var(--danger)" }}
          onClick={() => removeItem(item.id)}
          aria-label="Remove item"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );

  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 24 }}>
          <div>
            <div className="section-eyebrow">Your Basket</div>
            <h1 className="section-title">Shopping Cart</h1>
            <p className="section-subtitle">{cart.item_count} item(s) saved to your account</p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => clearCart("all")}>
            Clear Cart
          </button>
        </div>

        <div className="split-layout">
          <div className="stack" style={{ gap: 22 }}>
            {productItems.length > 0 && (
              <div className="panel">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <h2 className="row" style={{ fontSize: 18, gap: 8 }}>
                    <Package size={19} color="var(--primary)" />
                    Store Products ({cart.product_count})
                  </h2>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => clearCart("product")}
                  >
                    Remove all products
                  </button>
                </div>
                {productItems.map(renderRow)}
              </div>
            )}

            {foodItems.length > 0 && (
              <div className="panel">
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <div>
                    <h2 className="row" style={{ fontSize: 18, gap: 8 }}>
                      <Store size={19} color="var(--accent)" />
                      Restaurant Order: {cart.active_restaurant?.name}
                    </h2>
                    <p className="muted text-xs" style={{ marginTop: 2 }}>
                      Only items from {cart.active_restaurant?.name} can be included together.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => clearCart("food")}
                  >
                    Remove food items
                  </button>
                </div>
                {foodItems.map(renderRow)}
              </div>
            )}
          </div>

          <aside className="panel summary-card">
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>Order Summary</h2>
            {productItems.length > 0 && (
              <div className="summary-row">
                <span>Products Subtotal</span>
                <strong>{formatPrice(cart.product_subtotal)}</strong>
              </div>
            )}
            {foodItems.length > 0 && (
              <div className="summary-row">
                <span>Food Subtotal</span>
                <strong>{formatPrice(cart.food_subtotal)}</strong>
              </div>
            )}
            <div className="summary-row">
              <span>Subtotal</span>
              <strong>{formatPrice(cart.subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <strong>
                {Number(cart.delivery_fee) === 0 ? (
                  <span style={{ color: "var(--success)" }}>FREE</span>
                ) : (
                  formatPrice(cart.delivery_fee)
                )}
              </strong>
            </div>
            <div className="summary-row total">
              <span>Total Amount</span>
              <span>{formatPrice(cart.total_amount)}</span>
            </div>

            <div className="alert alert-info text-xs" style={{ margin: "14px 0 18px" }}>
              Payment Method: <strong>Cash on Delivery / Pay at Delivery</strong>
            </div>

            <Link to="/checkout" className="btn btn-primary btn-lg btn-block">
              Proceed to Checkout <ArrowRight size={16} />
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
