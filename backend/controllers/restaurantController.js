const { readDb, mutateDb, nextId, uniqueSlug, toBool, nowIso } = require("../data/db");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { fileUrlFromMulter } = require("../middleware/upload");
const { formatFoodItem, formatRestaurant } = require("../models/serializers");

const listRestaurants = asyncHandler(async (req, res) => {
  const db = readDb();
  let list = db.restaurants.filter((r) => req.query.include_hidden === "true" || r.is_available);

  if (req.query.search) {
    const q = req.query.search.trim().toLowerCase();
    list = list.filter((r) =>
      `${r.name} ${r.cuisine_type} ${r.location} ${r.description}`.toLowerCase().includes(q)
    );
  }
  if (req.query.category) {
    const slug = req.query.category;
    const cat = db.food_categories.find((c) => c.slug === slug);
    if (cat) {
      const matchingIds = new Set(
        db.food_items
          .filter((f) => f.is_available && Number(f.category_id) === Number(cat.id))
          .map((f) => Number(f.restaurant_id))
      );
      list = list.filter((r) => matchingIds.has(Number(r.id)));
    } else {
      list = [];
    }
  }
  if (req.query.popular === "true") list = list.filter((r) => r.is_popular);

  list = [...list].sort(
    (a, b) => Number(b.is_popular) - Number(a.is_popular) || Number(b.rating) - Number(a.rating)
  );

  res.json(
    list.map((r) => {
      const count = db.food_items.filter(
        (f) => Number(f.restaurant_id) === Number(r.id) && f.is_available
      ).length;
      return formatRestaurant(r, count);
    })
  );
});

const getRestaurantWithMenu = asyncHandler(async (req, res) => {
  const db = readDb();
  const r = db.restaurants.find((x) => Number(x.id) === Number(req.params.id));
  if (!r) throw new AppError("Restaurant not found.", 404);

  const catById = new Map(db.food_categories.map((c) => [Number(c.id), c]));
  const allMenu = db.food_items.filter(
    (f) => Number(f.restaurant_id) === Number(r.id) && f.is_available
  );

  const catIdsPresent = new Set(allMenu.map((f) => Number(f.category_id)));
  const categories = db.food_categories
    .filter((c) => catIdsPresent.has(Number(c.id)))
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  let items = allMenu;
  if (req.query.search) {
    const q = req.query.search.trim().toLowerCase();
    items = items.filter((f) => {
      const cn = catById.get(Number(f.category_id))?.name || "";
      return `${f.name} ${f.description} ${cn}`.toLowerCase().includes(q);
    });
  }
  if (req.query.category) {
    if (/^\d+$/.test(req.query.category)) {
      items = items.filter((f) => Number(f.category_id) === Number(req.query.category));
    } else {
      items = items.filter((f) => catById.get(Number(f.category_id))?.slug === req.query.category);
    }
  }
  if (req.query.is_veg === "true") items = items.filter((f) => f.is_veg);

  res.json({
    restaurant: formatRestaurant(r, allMenu.length),
    categories,
    items: items.map((f) => formatFoodItem(f, r, catById.get(Number(f.category_id)))),
  });
});

const createRestaurant = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  const location = String(req.body.location || "").trim();
  const deliveryFee = Number(req.body.delivery_fee ?? 2.49);

  if (!name || !description || !location) {
    throw new AppError("Name, description, and location are required.", 400);
  }
  if (deliveryFee < 0) throw new AppError("Delivery fee cannot be negative.", 400);

  const row = await mutateDb((db) => {
    const ts = nowIso();
    const r = {
      id: nextId(db, "restaurants"),
      name,
      slug: uniqueSlug(db.restaurants, name),
      cuisine_type: String(req.body.cuisine_type || "Multi-Cuisine").trim(),
      description,
      image_url: fileUrlFromMulter(req.file, "restaurants"),
      location,
      address: String(req.body.address || "").trim(),
      phone: String(req.body.phone || "").trim(),
      email: String(req.body.email || "").trim(),
      rating: 4.6,
      review_count: 1,
      opening_time: req.body.opening_time || "11:00",
      closing_time: req.body.closing_time || "23:00",
      delivery_fee: deliveryFee,
      estimated_delivery_minutes: Number(req.body.estimated_delivery_minutes ?? 30),
      is_open: toBool(req.body.is_open, true),
      is_popular: toBool(req.body.is_popular, false),
      is_available: toBool(req.body.is_available, true),
      created_at: ts,
      updated_at: ts,
    };
    db.restaurants.push(r);
    return r;
  });

  res.status(201).json(formatRestaurant(row, 0));
});

const updateRestaurant = asyncHandler(async (req, res) => {
  const result = await mutateDb((db) => {
    const r = db.restaurants.find((x) => Number(x.id) === Number(req.params.id));
    if (!r) throw new AppError("Restaurant not found.", 404);

    for (const f of ["name", "cuisine_type", "description", "location", "address", "phone", "email", "opening_time", "closing_time"]) {
      if (req.body[f] !== undefined) r[f] = String(req.body[f]).trim();
    }
    if (req.body.delivery_fee !== undefined) {
      const fee = Number(req.body.delivery_fee);
      if (fee < 0) throw new AppError("Delivery fee cannot be negative.", 400);
      r.delivery_fee = fee;
    }
    if (req.body.estimated_delivery_minutes !== undefined) {
      r.estimated_delivery_minutes = Number(req.body.estimated_delivery_minutes);
    }
    for (const b of ["is_open", "is_popular", "is_available"]) {
      if (req.body[b] !== undefined) r[b] = toBool(req.body[b]);
    }
    if (req.file) r.image_url = fileUrlFromMulter(req.file, "restaurants");
    r.updated_at = nowIso();

    const menuCount = db.food_items.filter(
      (i) => Number(i.restaurant_id) === Number(r.id) && i.is_available
    ).length;
    return { r, menuCount };
  });

  res.json(formatRestaurant(result.r, result.menuCount));
});

const deleteRestaurant = asyncHandler(async (req, res) => {
  await mutateDb((db) => {
    const id = Number(req.params.id);
    const idx = db.restaurants.findIndex((r) => Number(r.id) === id);
    if (idx === -1) throw new AppError("Restaurant not found.", 404);
    db.restaurants.splice(idx, 1);
    db.food_items = db.food_items.filter((f) => Number(f.restaurant_id) !== id);
  });
  res.json({ success: true, message: "Restaurant deleted." });
});

module.exports = {
  listRestaurants,
  getRestaurantWithMenu,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
};
