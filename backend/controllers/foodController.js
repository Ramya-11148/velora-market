const { readDb, mutateDb, nextId, uniqueSlug, toBool, nowIso } = require("../data/db");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { fileUrlFromMulter } = require("../middleware/upload");
const { formatFoodCategory, formatFoodItem } = require("../models/serializers");

const listFoodCategories = asyncHandler(async (_req, res) => {
  const db = readDb();
  const list = db.food_categories
    .map((c) => {
      const count = db.food_items.filter(
        (f) => Number(f.category_id) === Number(c.id) && f.is_available
      ).length;
      return formatFoodCategory(c, count);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(list);
});

const createFoodCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) throw new AppError("Category name is required.", 400);
  const row = await mutateDb((db) => {
    if (db.food_categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new AppError("Food category already exists.", 409);
    }
    const ts = nowIso();
    const cat = {
      id: nextId(db, "food_categories"),
      name,
      slug: uniqueSlug(db.food_categories, name),
      description: String(req.body.description || "").trim(),
      is_active: true,
      created_at: ts,
      updated_at: ts,
    };
    db.food_categories.push(cat);
    return cat;
  });
  res.status(201).json(formatFoodCategory(row, 0));
});

const deleteFoodCategory = asyncHandler(async (req, res) => {
  await mutateDb((db) => {
    const id = Number(req.params.id);
    if (db.food_items.some((f) => Number(f.category_id) === id)) {
      throw new AppError("Cannot delete category with existing food items.", 409);
    }
    const idx = db.food_categories.findIndex((c) => Number(c.id) === id);
    if (idx === -1) throw new AppError("Food category not found.", 404);
    db.food_categories.splice(idx, 1);
  });
  res.json({ success: true, message: "Food category deleted." });
});

const listFoodItems = asyncHandler(async (req, res) => {
  const db = readDb();
  const restById = new Map(db.restaurants.map((r) => [Number(r.id), r]));
  const catById = new Map(db.food_categories.map((c) => [Number(c.id), c]));

  let list = db.food_items.filter((f) => {
    if (req.query.include_hidden === "true") return true;
    const r = restById.get(Number(f.restaurant_id));
    return f.is_available && r && r.is_available;
  });

  if (req.query.restaurant) {
    list = list.filter((f) => Number(f.restaurant_id) === Number(req.query.restaurant));
  }
  if (req.query.category) {
    if (/^\d+$/.test(req.query.category)) {
      list = list.filter((f) => Number(f.category_id) === Number(req.query.category));
    } else {
      list = list.filter((f) => catById.get(Number(f.category_id))?.slug === req.query.category);
    }
  }
  if (req.query.search) {
    const q = req.query.search.trim().toLowerCase();
    list = list.filter((f) => {
      const r = restById.get(Number(f.restaurant_id));
      const c = catById.get(Number(f.category_id));
      return `${f.name} ${f.description} ${r?.name || ""} ${c?.name || ""}`.toLowerCase().includes(q);
    });
  }
  if (req.query.recommended === "true") list = list.filter((f) => f.is_recommended);
  if (req.query.is_veg === "true") list = list.filter((f) => f.is_veg);

  res.json(
    list.map((f) =>
      formatFoodItem(f, restById.get(Number(f.restaurant_id)), catById.get(Number(f.category_id)))
    )
  );
});

const getFoodItem = asyncHandler(async (req, res) => {
  const db = readDb();
  const f = db.food_items.find((x) => Number(x.id) === Number(req.params.id));
  if (!f) throw new AppError("Food item not found.", 404);
  const r = db.restaurants.find((x) => Number(x.id) === Number(f.restaurant_id));
  const c = db.food_categories.find((x) => Number(x.id) === Number(f.category_id));
  res.json(formatFoodItem(f, r, c));
});

const createFoodItem = asyncHandler(async (req, res) => {
  const restaurantId = Number(req.body.restaurant || req.body.restaurant_id);
  const categoryId = Number(req.body.category || req.body.category_id);
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  const price = Number(req.body.price);
  const discountPrice =
    req.body.discount_price !== undefined && req.body.discount_price !== "" && req.body.discount_price !== null
      ? Number(req.body.discount_price)
      : null;

  if (!restaurantId || !categoryId || !name || !description || !(price > 0)) {
    throw new AppError("Restaurant, category, name, description, and positive price are required.", 400);
  }
  if (discountPrice !== null && (discountPrice < 0 || discountPrice >= price)) {
    throw new AppError("Discount price must be lower than regular price.", 400);
  }

  const created = await mutateDb((db) => {
    const rest = db.restaurants.find((r) => Number(r.id) === restaurantId);
    const cat = db.food_categories.find((c) => Number(c.id) === categoryId);
    if (!rest) throw new AppError("Selected restaurant not found.", 400);
    if (!cat) throw new AppError("Selected food category not found.", 400);
    const ts = nowIso();
    const row = {
      id: nextId(db, "food_items"),
      restaurant_id: restaurantId,
      category_id: categoryId,
      name,
      slug: uniqueSlug(db.food_items, name, { restaurant_id: restaurantId }),
      description,
      price,
      discount_price: discountPrice,
      image_url: fileUrlFromMulter(req.file, "food_items"),
      rating: 4.7,
      prep_time_minutes: Number(req.body.prep_time_minutes ?? 20),
      is_veg: toBool(req.body.is_veg, true),
      is_spicy: toBool(req.body.is_spicy, false),
      is_recommended: toBool(req.body.is_recommended, false),
      is_available: toBool(req.body.is_available, true),
      created_at: ts,
      updated_at: ts,
    };
    db.food_items.push(row);
    return { row, rest, cat };
  });

  res.status(201).json(formatFoodItem(created.row, created.rest, created.cat));
});

const updateFoodItem = asyncHandler(async (req, res) => {
  const updated = await mutateDb((db) => {
    const f = db.food_items.find((x) => Number(x.id) === Number(req.params.id));
    if (!f) throw new AppError("Food item not found.", 404);
    if (req.body.restaurant !== undefined) f.restaurant_id = Number(req.body.restaurant);
    if (req.body.category !== undefined) f.category_id = Number(req.body.category);
    if (req.body.name !== undefined) f.name = String(req.body.name).trim();
    if (req.body.description !== undefined) f.description = String(req.body.description).trim();
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (!(price > 0)) throw new AppError("Price must be greater than zero.", 400);
      f.price = price;
    }
    if (req.body.discount_price !== undefined) {
      const d =
        req.body.discount_price === "" || req.body.discount_price === null
          ? null
          : Number(req.body.discount_price);
      if (d !== null && (d < 0 || d >= Number(f.price))) {
        throw new AppError("Discount price must be lower than regular price.", 400);
      }
      f.discount_price = d;
    }
    if (req.body.prep_time_minutes !== undefined) f.prep_time_minutes = Number(req.body.prep_time_minutes);
    for (const b of ["is_veg", "is_spicy", "is_recommended", "is_available"]) {
      if (req.body[b] !== undefined) f[b] = toBool(req.body[b]);
    }
    if (req.file) f.image_url = fileUrlFromMulter(req.file, "food_items");
    f.updated_at = nowIso();

    const rest = db.restaurants.find((r) => Number(r.id) === Number(f.restaurant_id));
    const cat = db.food_categories.find((c) => Number(c.id) === Number(f.category_id));
    return { f, rest, cat };
  });

  res.json(formatFoodItem(updated.f, updated.rest, updated.cat));
});

const deleteFoodItem = asyncHandler(async (req, res) => {
  await mutateDb((db) => {
    const idx = db.food_items.findIndex((f) => Number(f.id) === Number(req.params.id));
    if (idx === -1) throw new AppError("Food item not found.", 404);
    db.food_items.splice(idx, 1);
  });
  res.json({ success: true, message: "Food item deleted." });
});

module.exports = {
  listFoodCategories,
  createFoodCategory,
  deleteFoodCategory,
  listFoodItems,
  getFoodItem,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
};
