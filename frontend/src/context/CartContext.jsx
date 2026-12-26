import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cartAPI, extractErrorMessage } from "../services/api";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  item_count: 0,
  product_count: 0,
  food_count: 0,
  product_subtotal: "0.00",
  food_subtotal: "0.00",
  subtotal: "0.00",
  product_delivery_fee: "0.00",
  restaurant_delivery_fee: "0.00",
  delivery_fee: "0.00",
  total_amount: "0.00",
  active_restaurant: null,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [conflict, setConflict] = useState(null);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const res = await cartAPI.getCart();
      setCart(res.data);
    } catch {
      // Keep current cart state on transient error
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addProduct = useCallback(
    async (productId, quantity = 1) => {
      if (!isAuthenticated) {
        showToast("Please sign in to add items to your cart.", "info");
        navigate("/login");
        return false;
      }
      try {
        const res = await cartAPI.addItem({
          item_type: "product",
          product_id: productId,
          quantity,
        });
        setCart(res.data.cart);
        showToast(res.data.message || "Added to cart", "success");
        return true;
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
        return false;
      }
    },
    [isAuthenticated, navigate, showToast]
  );

  const addFoodItem = useCallback(
    async (foodItemId, quantity = 1, replaceRestaurant = false) => {
      if (!isAuthenticated) {
        showToast("Please sign in to order food items.", "info");
        navigate("/login");
        return false;
      }
      try {
        const res = await cartAPI.addItem({
          item_type: "food",
          food_item_id: foodItemId,
          quantity,
          replace_restaurant: replaceRestaurant,
        });
        setCart(res.data.cart);
        setConflict(null);
        showToast(res.data.message || "Added to cart", "success");
        return true;
      } catch (err) {
        const data = err?.response?.data;
        if (data?.code === "DIFFERENT_RESTAURANT") {
          setConflict({
            existingRestaurant: data.existing_restaurant,
            newRestaurant: data.new_restaurant,
            foodItemId,
            quantity,
          });
          return false;
        }
        showToast(extractErrorMessage(err), "error");
        return false;
      }
    },
    [isAuthenticated, navigate, showToast]
  );

  const confirmReplaceRestaurant = useCallback(async () => {
    if (!conflict) return;
    await addFoodItem(conflict.foodItemId, conflict.quantity, true);
  }, [conflict, addFoodItem]);

  const dismissConflict = useCallback(() => setConflict(null), []);

  const updateQuantity = useCallback(
    async (cartItemId, quantity) => {
      try {
        const res = await cartAPI.updateItem(cartItemId, quantity);
        setCart(res.data.cart);
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
      }
    },
    [showToast]
  );

  const removeItem = useCallback(
    async (cartItemId) => {
      try {
        const res = await cartAPI.removeItem(cartItemId);
        setCart(res.data.cart);
        showToast("Item removed from cart.", "info");
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
      }
    },
    [showToast]
  );

  const clearCart = useCallback(
    async (type = "all") => {
      try {
        const res = await cartAPI.clear(type);
        setCart(res.data.cart);
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
      }
    },
    [showToast]
  );

  const resetLocalCart = useCallback(() => setCart(EMPTY_CART), []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        fetchCart,
        addProduct,
        addFoodItem,
        updateQuantity,
        removeItem,
        clearCart,
        resetLocalCart,
        conflict,
        confirmReplaceRestaurant,
        dismissConflict,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
