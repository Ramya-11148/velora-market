const {
  readDb,
  mutateDb,
  nextId,
  generateOrderNumber,
  effectivePrice,
  roundMoney,
  nowIso,
} = require("../data/db");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { formatOrder } = require("../models/serializers");
const { DEFAULT_PRODUCT_DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } = require("../services/cartService");
const {
  BASE_CURRENCY,
  getExchangeRates,
  resolveCurrencyInfo,
  convertAmount,
} = require("../services/currencyService");

const placeOrder = asyncHandler(async (req, res) => {
  const customerName = String(req.body.customer_name || "").trim();
  const phoneNumber = String(req.body.phone_number || "").trim();
  const deliveryAddress = String(req.body.delivery_address || "").trim();
  const orderNotes = String(req.body.order_notes || "").trim();

  if (!customerName || !phoneNumber || !deliveryAddress) {
    throw new AppError("Customer name, phone number, and delivery address are required.", 400);
  }

  // Securely resolve currency & exchange rate on the server (never trust client-sent totals or rates)
  const { rates } = await getExchangeRates();
  const currencyInfo = resolveCurrencyInfo(req.body.currency_code, req.body.country_code);
  const orderCurrency = currencyInfo.currency;
  const exchangeRateUsed = Number(rates[orderCurrency] || 1);

  const order = await mutateDb((db) => {
    const cart = db.carts.find((c) => Number(c.user_id) === Number(req.user.id));
    if (!cart) throw new AppError("Your cart is empty.", 400);
    const items = db.cart_items.filter((ci) => Number(ci.cart_id) === Number(cart.id));
    if (items.length === 0) throw new AppError("Your cart is empty.", 400);

    const validatedProducts = [];
    const validatedFoods = [];
    const restIds = new Set();

    for (const ci of items) {
      if (ci.item_type === "product") {
        const p = db.products.find((x) => Number(x.id) === Number(ci.product_id));
        if (!p || !p.is_available) throw new AppError("A product in your cart is no longer available.", 400);
        if (Number(p.stock) < Number(ci.quantity)) {
          throw new AppError(`Insufficient stock for ${p.name}. Only ${p.stock} left.`, 400);
        }
        validatedProducts.push({ ci, p });
      } else {
        const f = db.food_items.find((x) => Number(x.id) === Number(ci.food_item_id));
        if (!f || !f.is_available) throw new AppError("A food item in your cart is unavailable.", 400);
        const r = db.restaurants.find((x) => Number(x.id) === Number(f.restaurant_id));
        if (!r || !r.is_available || !r.is_open) {
          throw new AppError(`${r?.name || "Restaurant"} is currently closed.`, 400);
        }
        restIds.add(r.id);
        validatedFoods.push({ ci, f, r });
      }
    }

    if (restIds.size > 1) {
      throw new AppError("Food items from different restaurants cannot be mixed in one order.", 400);
    }

    let prodSub = 0;
    let foodSub = 0;
    validatedProducts.forEach(({ ci, p }) => {
      prodSub += roundMoney(effectivePrice(p.price, p.discount_price) * Number(ci.quantity));
    });
    validatedFoods.forEach(({ ci, f }) => {
      foodSub += roundMoney(effectivePrice(f.price, f.discount_price) * Number(ci.quantity));
    });
    prodSub = roundMoney(prodSub);
    foodSub = roundMoney(foodSub);
    const subtotal = roundMoney(prodSub + foodSub);

    const prodFee =
      validatedProducts.length > 0 && prodSub < FREE_DELIVERY_THRESHOLD
        ? roundMoney(DEFAULT_PRODUCT_DELIVERY_FEE)
        : 0;
    const restObj = validatedFoods.length > 0 ? validatedFoods[0].r : null;
    const restFee = restObj ? roundMoney(restObj.delivery_fee) : 0;
    const deliveryFee = roundMoney(prodFee + restFee);
    const totalAmount = roundMoney(subtotal + deliveryFee);

    let orderType = "product";
    if (validatedProducts.length > 0 && validatedFoods.length > 0) orderType = "mixed";
    else if (validatedFoods.length > 0) orderType = "restaurant";

    const ts = nowIso();
    const o = {
      id: nextId(db, "orders"),
      order_number: generateOrderNumber(),
      user_id: req.user.id,
      order_type: orderType,
      restaurant_id: restObj ? restObj.id : null,
      customer_name: customerName,
      phone_number: phoneNumber,
      delivery_address: deliveryAddress,
      order_notes: orderNotes,
      base_currency: BASE_CURRENCY,
      country_code: currencyInfo.code,
      currency_code: orderCurrency,
      order_currency: orderCurrency,
      exchange_rate_used: exchangeRateUsed,
      subtotal,
      delivery_fee: deliveryFee,
      total_amount: totalAmount,
      display_subtotal: convertAmount(subtotal, exchangeRateUsed, orderCurrency),
      display_delivery_fee: convertAmount(deliveryFee, exchangeRateUsed, orderCurrency),
      display_total_amount: convertAmount(totalAmount, exchangeRateUsed, orderCurrency),
      payment_method: "Cash on Delivery",
      status: "Pending",
      created_at: ts,
      updated_at: ts,
    };
    db.orders.push(o);

    for (const { ci, p } of validatedProducts) {
      const cat = db.product_categories.find((c) => Number(c.id) === Number(p.category_id));
      const unit = effectivePrice(p.price, p.discount_price);
      const lineTotal = roundMoney(unit * Number(ci.quantity));
      db.order_items.push({
        id: nextId(db, "order_items"),
        order_id: o.id,
        item_type: "product",
        product_id: p.id,
        food_item_id: null,
        restaurant_id: null,
        item_name: p.name,
        item_subtitle: cat ? cat.name : "Product",
        item_image_url: p.image_url || "",
        original_unit_price: unit,
        unit_price: unit,
        quantity: Number(ci.quantity),
        line_total: lineTotal,
        currency_code: orderCurrency,
        exchange_rate_used: exchangeRateUsed,
        display_unit_price: convertAmount(unit, exchangeRateUsed, orderCurrency),
        display_line_total: convertAmount(lineTotal, exchangeRateUsed, orderCurrency),
      });
      p.stock = Number(p.stock) - Number(ci.quantity);
      p.updated_at = ts;
    }

    for (const { ci, f, r } of validatedFoods) {
      const unit = effectivePrice(f.price, f.discount_price);
      const lineTotal = roundMoney(unit * Number(ci.quantity));
      db.order_items.push({
        id: nextId(db, "order_items"),
        order_id: o.id,
        item_type: "food",
        product_id: null,
        food_item_id: f.id,
        restaurant_id: r.id,
        item_name: f.name,
        item_subtitle: r.name,
        item_image_url: f.image_url || "",
        original_unit_price: unit,
        unit_price: unit,
        quantity: Number(ci.quantity),
        line_total: lineTotal,
        currency_code: orderCurrency,
        exchange_rate_used: exchangeRateUsed,
        display_unit_price: convertAmount(unit, exchangeRateUsed, orderCurrency),
        display_line_total: convertAmount(lineTotal, exchangeRateUsed, orderCurrency),
      });
    }

    db.cart_items = db.cart_items.filter((ci) => Number(ci.cart_id) !== Number(cart.id));
    return formatOrder(o, db);
  });

  res.status(201).json({ success: true, message: "Order placed successfully.", order });
});

const listMyOrders = asyncHandler(async (req, res) => {
  const db = readDb();
  const list = db.orders
    .filter((o) => Number(o.user_id) === Number(req.user.id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((o) => formatOrder(o, db));
  res.json(list);
});

const getOrderDetail = asyncHandler(async (req, res) => {
  const db = readDb();
  const o = db.orders.find((x) => {
    if (Number(x.id) !== Number(req.params.id)) return false;
    return req.user.role === "admin" || Number(x.user_id) === Number(req.user.id);
  });
  if (!o) throw new AppError("Order not found.", 404);
  res.json(formatOrder(o, db));
});

const cancelOrder = asyncHandler(async (req, res) => {
  const updated = await mutateDb((db) => {
    const o = db.orders.find(
      (x) => Number(x.id) === Number(req.params.id) && Number(x.user_id) === Number(req.user.id)
    );
    if (!o) throw new AppError("Order not found.", 404);
    if (!["Pending", "Confirmed"].includes(o.status)) {
      throw new AppError("Only Pending or Confirmed orders can be cancelled.", 400);
    }
    o.status = "Cancelled";
    o.updated_at = nowIso();
    db.order_items
      .filter((i) => Number(i.order_id) === Number(o.id) && i.item_type === "product" && i.product_id)
      .forEach((i) => {
        const p = db.products.find((x) => Number(x.id) === Number(i.product_id));
        if (p) p.stock = Number(p.stock) + Number(i.quantity);
      });
    return formatOrder(o, db);
  });
  res.json({ success: true, message: "Order cancelled.", order: updated });
});

module.exports = { placeOrder, listMyOrders, getOrderDetail, cancelOrder };
