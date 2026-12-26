const { readDb, mutateDb, nextId, nowIso } = require("../data/db");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { buildCartState, getOrCreateCart } = require("../services/cartService");

const getCart = asyncHandler(async (req, res) => {
  res.json(buildCartState(readDb(), req.user.id));
});

const addToCart = asyncHandler(async (req, res) => {
  const itemType = String(req.body.item_type || "").trim().toLowerCase();
  const quantity = Number(req.body.quantity ?? 1);
  const replaceRestaurant = Boolean(req.body.replace_restaurant);

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new AppError("Quantity must be a positive integer.", 400);
  }

  const out = await mutateDb((db) => {
    const cart = getOrCreateCart(db, req.user.id);

    if (itemType === "product") {
      const productId = Number(req.body.product_id || req.body.item_id);
      const product = db.products.find((p) => Number(p.id) === productId && p.is_available);
      if (!product) throw new AppError("Product not found or unavailable.", 404);
      if (Number(product.stock) <= 0) throw new AppError("This product is out of stock.", 400);

      const existing = db.cart_items.find(
        (ci) =>
          Number(ci.cart_id) === Number(cart.id) &&
          ci.item_type === "product" &&
          Number(ci.product_id) === Number(product.id)
      );
      const nextQty = existing ? Number(existing.quantity) + quantity : quantity;
      if (nextQty > Number(product.stock)) {
        throw new AppError(`Only ${product.stock} unit(s) available in stock.`, 400);
      }

      if (existing) {
        existing.quantity = nextQty;
        existing.updated_at = nowIso();
      } else {
        db.cart_items.push({
          id: nextId(db, "cart_items"),
          cart_id: cart.id,
          item_type: "product",
          product_id: product.id,
          food_item_id: null,
          restaurant_id: null,
          quantity: nextQty,
          created_at: nowIso(),
          updated_at: nowIso(),
        });
      }
      return { message: `${product.name} added to cart.`, cart: buildCartState(db, req.user.id) };
    }

    if (itemType === "food") {
      const foodId = Number(req.body.food_item_id || req.body.item_id);
      const food = db.food_items.find((f) => Number(f.id) === foodId && f.is_available);
      if (!food) throw new AppError("Food item not found or unavailable.", 404);
      const rest = db.restaurants.find((r) => Number(r.id) === Number(food.restaurant_id));
      if (!rest || !rest.is_available) throw new AppError("Restaurant is unavailable.", 404);
      if (!rest.is_open) throw new AppError(`${rest.name} is currently closed.`, 400);

      // Block mixing food from different restaurants
      const existingFood = db.cart_items.find(
        (ci) => Number(ci.cart_id) === Number(cart.id) && ci.item_type === "food"
      );
      if (existingFood && Number(existingFood.restaurant_id) !== Number(rest.id)) {
        if (!replaceRestaurant) {
          const oldRest = db.restaurants.find((r) => Number(r.id) === Number(existingFood.restaurant_id));
          throw new AppError(
            `Your cart already contains items from ${oldRest?.name || "another restaurant"}. You cannot mix food items from different restaurants.`,
            400,
            {
              code: "DIFFERENT_RESTAURANT",
              existing_restaurant: { id: existingFood.restaurant_id, name: oldRest?.name || "" },
              new_restaurant: { id: rest.id, name: rest.name },
            }
          );
        }
        db.cart_items = db.cart_items.filter(
          (ci) => !(Number(ci.cart_id) === Number(cart.id) && ci.item_type === "food")
        );
      }

      const same = db.cart_items.find(
        (ci) =>
          Number(ci.cart_id) === Number(cart.id) &&
          ci.item_type === "food" &&
          Number(ci.food_item_id) === Number(food.id)
      );
      if (same) {
        same.quantity = Number(same.quantity) + quantity;
        same.updated_at = nowIso();
      } else {
        db.cart_items.push({
          id: nextId(db, "cart_items"),
          cart_id: cart.id,
          item_type: "food",
          product_id: null,
          food_item_id: food.id,
          restaurant_id: rest.id,
          quantity,
          created_at: nowIso(),
          updated_at: nowIso(),
        });
      }
      return { message: `${food.name} added to cart.`, cart: buildCartState(db, req.user.id) };
    }

    throw new AppError("item_type must be 'product' or 'food'.", 400);
  });

  res.json({ success: true, ...out });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const itemId = Number(req.params.id || req.body.id || req.body.item_id);
  const quantity = Number(req.body.quantity);
  if (!itemId || !Number.isInteger(quantity)) {
    throw new AppError("Valid item id and integer quantity are required.", 400);
  }

  const out = await mutateDb((db) => {
    const cart = getOrCreateCart(db, req.user.id);
    const idx = db.cart_items.findIndex(
      (ci) => Number(ci.id) === itemId && Number(ci.cart_id) === Number(cart.id)
    );
    if (idx === -1) throw new AppError("Cart item not found.", 404);
    const ci = db.cart_items[idx];

    if (quantity <= 0) {
      db.cart_items.splice(idx, 1);
      return { message: "Item removed from cart.", cart: buildCartState(db, req.user.id) };
    }

    if (ci.item_type === "product") {
      const p = db.products.find((x) => Number(x.id) === Number(ci.product_id));
      if (!p || quantity > Number(p.stock)) {
        throw new AppError(`Only ${p ? p.stock : 0} unit(s) available in stock.`, 400);
      }
    }

    ci.quantity = quantity;
    ci.updated_at = nowIso();
    return { message: "Cart updated.", cart: buildCartState(db, req.user.id) };
  });

  res.json({ success: true, ...out });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const itemId = Number(req.params.id);
  const cart = await mutateDb((db) => {
    const c = getOrCreateCart(db, req.user.id);
    const idx = db.cart_items.findIndex(
      (ci) => Number(ci.id) === itemId && Number(ci.cart_id) === Number(c.id)
    );
    if (idx === -1) throw new AppError("Cart item not found.", 404);
    db.cart_items.splice(idx, 1);
    return buildCartState(db, req.user.id);
  });
  res.json({ success: true, message: "Item removed from cart.", cart });
});

const clearCart = asyncHandler(async (req, res) => {
  const type = req.query.type || "all";
  const cart = await mutateDb((db) => {
    const c = getOrCreateCart(db, req.user.id);
    if (type === "product") {
      db.cart_items = db.cart_items.filter(
        (ci) => !(Number(ci.cart_id) === Number(c.id) && ci.item_type === "product")
      );
    } else if (type === "food") {
      db.cart_items = db.cart_items.filter(
        (ci) => !(Number(ci.cart_id) === Number(c.id) && ci.item_type === "food")
      );
    } else {
      db.cart_items = db.cart_items.filter((ci) => Number(ci.cart_id) !== Number(c.id));
    }
    return buildCartState(db, req.user.id);
  });
  res.json({ success: true, message: "Cart cleared.", cart });
});

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
