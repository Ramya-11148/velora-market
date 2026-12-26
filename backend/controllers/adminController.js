const { readDb, mutateDb, roundMoney, nowIso } = require("../data/db");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { formatOrder, formatProduct, formatUser } = require("../models/serializers");

const VALID_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const getDashboardStats = asyncHandler(async (_req, res) => {
  const db = readDb();
  const revenue = db.orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const ordersByStatus = {};
  for (const s of VALID_STATUSES) ordersByStatus[s] = 0;
  for (const o of db.orders) {
    ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
  }

  const recentOrders = [...db.orders]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 8)
    .map((o) => formatOrder(o, db));

  const catById = new Map(db.product_categories.map((c) => [Number(c.id), c]));
  const lowStock = db.products
    .filter((p) => Number(p.stock) <= 10)
    .sort((a, b) => Number(a.stock) - Number(b.stock))
    .slice(0, 6)
    .map((p) => formatProduct(p, catById.get(Number(p.category_id))));

  res.json({
    total_users: db.users.length,
    active_users: db.users.filter((u) => u.is_active).length,
    total_products: db.products.length,
    total_restaurants: db.restaurants.length,
    total_food_items: db.food_items.length,
    total_orders: db.orders.length,
    total_revenue: roundMoney(revenue).toFixed(2),
    orders_by_status: ordersByStatus,
    recent_orders: recentOrders,
    low_stock_products: lowStock,
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const db = readDb();
  let list = [...db.users];
  if (req.query.search) {
    const q = req.query.search.trim().toLowerCase();
    list = list.filter((u) => `${u.full_name} ${u.email} ${u.phone_number}`.toLowerCase().includes(q));
  }
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json(
    list.map((u) =>
      formatUser(u, {
        order_count: db.orders.filter((o) => Number(o.user_id) === Number(u.id)).length,
      })
    )
  );
});

const getUserDetail = asyncHandler(async (req, res) => {
  const db = readDb();
  const u = db.users.find((x) => Number(x.id) === Number(req.params.id));
  if (!u) throw new AppError("User not found.", 404);
  const orders = db.orders
    .filter((o) => Number(o.user_id) === Number(u.id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((o) => formatOrder(o, db));
  res.json({ user: formatUser(u, { order_count: orders.length }), orders });
});

const updateUser = asyncHandler(async (req, res) => {
  const targetId = Number(req.params.id);
  const updated = await mutateDb((db) => {
    const u = db.users.find((x) => Number(x.id) === targetId);
    if (!u) throw new AppError("User not found.", 404);
    if (targetId === req.user.id && req.body.is_active === false) {
      throw new AppError("You cannot deactivate your own admin account.", 400);
    }
    if (req.body.is_active !== undefined) u.is_active = Boolean(req.body.is_active);
    u.updated_at = nowIso();
    return u;
  });
  res.json({ success: true, message: "User updated.", user: formatUser(updated) });
});

const listAllOrders = asyncHandler(async (req, res) => {
  const db = readDb();
  let list = [...db.orders];
  if (req.query.search) {
    const q = req.query.search.trim().toLowerCase();
    list = list.filter((o) => {
      const u = db.users.find((x) => Number(x.id) === Number(o.user_id));
      return `${o.order_number} ${o.customer_name} ${o.phone_number} ${u?.email || ""}`
        .toLowerCase()
        .includes(q);
    });
  }
  if (req.query.status) list = list.filter((o) => o.status === req.query.status);
  if (req.query.date_from) list = list.filter((o) => o.created_at.slice(0, 10) >= req.query.date_from);
  if (req.query.date_to) list = list.filter((o) => o.created_at.slice(0, 10) <= req.query.date_to);
  list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json(list.map((o) => formatOrder(o, db)));
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const nextStatus = String(req.body.status || "").trim();
  if (!VALID_STATUSES.includes(nextStatus)) {
    throw new AppError("Invalid order status.", 400);
  }
  const updatedOrder = await mutateDb((db) => {
    const o = db.orders.find((x) => Number(x.id) === Number(req.params.id));
    if (!o) throw new AppError("Order not found.", 404);
    if (o.status !== "Cancelled" && nextStatus === "Cancelled") {
      db.order_items
        .filter((i) => Number(i.order_id) === Number(o.id) && i.item_type === "product" && i.product_id)
        .forEach((i) => {
          const p = db.products.find((x) => Number(x.id) === Number(i.product_id));
          if (p) p.stock = Number(p.stock) + Number(i.quantity);
        });
    }
    o.status = nextStatus;
    o.updated_at = nowIso();
    return formatOrder(o, db);
  });
  res.json({ success: true, message: `Status updated to ${nextStatus}.`, order: updatedOrder });
});

module.exports = {
  getDashboardStats,
  listUsers,
  getUserDetail,
  updateUser,
  listAllOrders,
  updateOrderStatus,
};
