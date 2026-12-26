const { effectivePrice, roundMoney, nextId, nowIso } = require("../data/db");

const DEFAULT_PRODUCT_DELIVERY_FEE = Number(process.env.DEFAULT_PRODUCT_DELIVERY_FEE || 4.99);
const FREE_DELIVERY_THRESHOLD = Number(process.env.FREE_DELIVERY_THRESHOLD || 75.0);

function getOrCreateCart(db, userId) {
  let cart = db.carts.find((c) => Number(c.user_id) === Number(userId));
  if (!cart) {
    cart = {
      id: nextId(db, "carts"),
      user_id: Number(userId),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.carts.push(cart);
  }
  return cart;
}

function buildCartState(db, userId) {
  const cart = db.carts.find((c) => Number(c.user_id) === Number(userId));
  if (!cart) {
    return {
      id: null,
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
  }

  const rawItems = db.cart_items.filter((i) => Number(i.cart_id) === Number(cart.id));
  let productSubtotal = 0;
  let foodSubtotal = 0;
  let productCount = 0;
  let foodCount = 0;
  let activeRestaurant = null;

  const items = rawItems
    .map((ci) => {
      if (ci.item_type === "product") {
        const p = db.products.find((x) => Number(x.id) === Number(ci.product_id));
        if (!p) return null;
        const cat = db.product_categories.find((c) => Number(c.id) === Number(p.category_id));
        const unit = effectivePrice(p.price, p.discount_price);
        const qty = Number(ci.quantity);
        const lineTotal = roundMoney(unit * qty);
        productSubtotal += lineTotal;
        productCount += qty;
        return {
          id: ci.id,
          item_type: "product",
          item_id: p.id,
          product: p.id,
          food_item: null,
          restaurant_id: null,
          restaurant_name: null,
          name: p.name,
          subtitle: cat ? cat.name : "Product",
          image: p.image_url,
          unit_price: unit.toFixed(2),
          regular_price: roundMoney(p.price).toFixed(2),
          quantity: qty,
          line_total: lineTotal.toFixed(2),
          max_stock: Number(p.stock || 0),
          is_available: Boolean(p.is_available) && Number(p.stock || 0) > 0,
        };
      }

      const f = db.food_items.find((x) => Number(x.id) === Number(ci.food_item_id));
      if (!f) return null;
      const r = db.restaurants.find((x) => Number(x.id) === Number(f.restaurant_id));
      const unit = effectivePrice(f.price, f.discount_price);
      const qty = Number(ci.quantity);
      const lineTotal = roundMoney(unit * qty);
      foodSubtotal += lineTotal;
      foodCount += qty;
      if (!activeRestaurant && r) {
        activeRestaurant = {
          id: r.id,
          name: r.name,
          location: r.location || "",
          delivery_fee: roundMoney(r.delivery_fee).toFixed(2),
          raw_fee: roundMoney(r.delivery_fee),
        };
      }
      return {
        id: ci.id,
        item_type: "food",
        item_id: f.id,
        product: null,
        food_item: f.id,
        restaurant_id: r ? r.id : null,
        restaurant_name: r ? r.name : "",
        name: f.name,
        subtitle: r ? r.name : "Food",
        image: f.image_url,
        unit_price: unit.toFixed(2),
        regular_price: roundMoney(f.price).toFixed(2),
        quantity: qty,
        line_total: lineTotal.toFixed(2),
        max_stock: null,
        is_available: Boolean(f.is_available) && (!r || (r.is_available && r.is_open)),
      };
    })
    .filter(Boolean);

  productSubtotal = roundMoney(productSubtotal);
  foodSubtotal = roundMoney(foodSubtotal);
  const subtotal = roundMoney(productSubtotal + foodSubtotal);
  const productFee =
    productCount > 0 && productSubtotal < FREE_DELIVERY_THRESHOLD
      ? roundMoney(DEFAULT_PRODUCT_DELIVERY_FEE)
      : 0;
  const restFee = activeRestaurant ? activeRestaurant.raw_fee : 0;
  const deliveryFee = roundMoney(productFee + restFee);
  const totalAmount = roundMoney(subtotal + deliveryFee);

  return {
    id: cart.id,
    items,
    item_count: productCount + foodCount,
    product_count: productCount,
    food_count: foodCount,
    product_subtotal: productSubtotal.toFixed(2),
    food_subtotal: foodSubtotal.toFixed(2),
    subtotal: subtotal.toFixed(2),
    product_delivery_fee: productFee.toFixed(2),
    restaurant_delivery_fee: restFee.toFixed(2),
    delivery_fee: deliveryFee.toFixed(2),
    total_amount: totalAmount.toFixed(2),
    active_restaurant: activeRestaurant
      ? {
          id: activeRestaurant.id,
          name: activeRestaurant.name,
          location: activeRestaurant.location,
          delivery_fee: activeRestaurant.delivery_fee,
        }
      : null,
  };
}

module.exports = {
  getOrCreateCart,
  buildCartState,
  DEFAULT_PRODUCT_DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
};
