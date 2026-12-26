import { AlertTriangle } from "lucide-react";
import { useCart } from "../context/CartContext";

export function RestaurantConflictModal() {
  const { conflict, confirmReplaceRestaurant, dismissConflict } = useCart();
  if (!conflict) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal narrow">
        <div className="row" style={{ marginBottom: 14 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: "var(--warning-soft)",
              color: "var(--warning)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <AlertTriangle size={22} />
          </div>
          <h3 style={{ fontSize: 19 }}>Start a new restaurant order?</h3>
        </div>
        <p className="secondary" style={{ fontSize: 14.5, marginBottom: 22, lineHeight: 1.6 }}>
          Your cart currently contains food items from{" "}
          <strong>{conflict.existingRestaurant?.name}</strong>. Items from different restaurants
          cannot be mixed in the same order. Replacing will clear only your previous restaurant
          items (your retail products stay safe in the cart).
        </p>
        <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="btn btn-outline" onClick={dismissConflict}>
            Keep Existing
          </button>
          <button type="button" className="btn btn-accent" onClick={confirmReplaceRestaurant}>
            Switch to {conflict.newRestaurant?.name}
          </button>
        </div>
      </div>
    </div>
  );
}
