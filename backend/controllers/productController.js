const { readDb, mutateDb, nextId, uniqueSlug, toBool, nowIso, effectivePrice } = require("../data/db");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { fileUrlFromMulter } = require("../middleware/upload");
const { formatProduct, formatProductCategory } = require("../models/serializers");

const listCategories = asyncHandler(async (req, res) => {
  const db = readDb();
  const includeAll = req.query.all === "true";
  const cats = db.product_categories
    .filter((c) => includeAll || c.is_active)
    .map((c) => {
      const count = db.products.filter(
        (p) => Number(p.category_id) === Number(c.id) && (includeAll || p.is_available)
      ).length;
      return formatProductCategory(c, count);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(cats);
});

const createCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  if (!name) throw new AppError("Category name is required.", 400);
  const cat = await mutateDb((db) => {
    if (db.product_categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new AppError("Category already exists.", 409);
    }
    const ts = nowIso();
    const row = {
      id: nextId(db, "product_categories"),
      name,
      slug: uniqueSlug(db.product_categories, name),
      description: String(req.body.description || "").trim(),
      icon: String(req.body.icon || "Package").trim(),
      image_url: fileUrlFromMulter(req.file, "product_categories"),
      is_active: true,
      created_at: ts,
      updated_at: ts,
    };
    db.product_categories.push(row);
    return row;
  });
  res.status(201).json(formatProductCategory(cat, 0));
});

const deleteCategory = asyncHandler(async (req, res) => {
  await mutateDb((db) => {
    const id = Number(req.params.id);
    if (db.products.some((p) => Number(p.category_id) === id)) {
      throw new AppError("Cannot delete category that still contains products.", 409);
    }
    const idx = db.product_categories.findIndex((c) => Number(c.id) === id);
    if (idx === -1) throw new AppError("Category not found.", 404);
    db.product_categories.splice(idx, 1);
  });
  res.json({ success: true, message: "Category deleted." });
});

const listProducts = asyncHandler(async (req, res) => {
  const db = readDb();
  const catById = new Map(db.product_categories.map((c) => [Number(c.id), c]));

  let list = db.products.filter((p) => req.query.include_hidden === "true" || p.is_available);

  if (req.query.category) {
    if (/^\d+$/.test(req.query.category)) {
      list = list.filter((p) => Number(p.category_id) === Number(req.query.category));
    } else {
      list = list.filter((p) => catById.get(Number(p.category_id))?.slug === req.query.category);
    }
  }
  if (req.query.search) {
    const q = req.query.search.trim().toLowerCase();
    list = list.filter((p) => {
      const catName = catById.get(Number(p.category_id))?.name || "";
      return `${p.name} ${p.description} ${p.brand} ${p.sku} ${catName}`.toLowerCase().includes(q);
    });
  }
  if (req.query.featured === "true" || req.query.featured === "1") {
    list = list.filter((p) => p.is_featured);
  }
  if (req.query.trending === "true" || req.query.trending === "1") {
    list = list.filter((p) => p.is_trending);
  }
  if (req.query.on_sale === "true" || req.query.on_sale === "1") {
    list = list.filter(
      (p) => p.discount_price !== null && Number(p.discount_price) > 0 && Number(p.discount_price) < Number(p.price)
    );
  }

  const sort = req.query.ordering || "newest";
  list = [...list].sort((a, b) => {
    if (sort === "price") return effectivePrice(a.price, a.discount_price) - effectivePrice(b.price, b.discount_price);
    if (sort === "-price") return effectivePrice(b.price, b.discount_price) - effectivePrice(a.price, a.discount_price);
    if (sort === "popular") return Number(b.review_count || 0) - Number(a.review_count || 0);
    if (sort === "-rating") return Number(b.rating || 0) - Number(a.rating || 0);
    if (sort === "name") return a.name.localeCompare(b.name);
    return new Date(b.created_at) - new Date(a.created_at);
  });

  res.json(list.map((p) => formatProduct(p, catById.get(Number(p.category_id)))));
});

const getProduct = asyncHandler(async (req, res) => {
  const db = readDb();
  const p = db.products.find((x) => Number(x.id) === Number(req.params.id));
  if (!p) throw new AppError("Product not found.", 404);
  const cat = db.product_categories.find((c) => Number(c.id) === Number(p.category_id));
  res.json(formatProduct(p, cat));
});

const createProduct = asyncHandler(async (req, res) => {
  const categoryId = Number(req.body.category || req.body.category_id);
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  const price = Number(req.body.price);
  const discountPrice =
    req.body.discount_price !== undefined && req.body.discount_price !== "" && req.body.discount_price !== null
      ? Number(req.body.discount_price)
      : null;
  const stock = Number(req.body.stock ?? 0);

  if (!categoryId || !name || !description || !(price > 0)) {
    throw new AppError("Category, name, description, and positive price are required.", 400);
  }
  if (stock < 0) throw new AppError("Stock cannot be negative.", 400);
  if (discountPrice !== null && (discountPrice < 0 || discountPrice >= price)) {
    throw new AppError("Discount price must be lower than regular price.", 400);
  }

  const created = await mutateDb((db) => {
    const cat = db.product_categories.find((c) => Number(c.id) === categoryId);
    if (!cat) throw new AppError("Selected product category does not exist.", 400);
    const ts = nowIso();
    const row = {
      id: nextId(db, "products"),
      category_id: categoryId,
      name,
      slug: uniqueSlug(db.products, name),
      brand: String(req.body.brand || "").trim(),
      sku: req.body.sku ? String(req.body.sku).trim() : "",
      description,
      price,
      discount_price: discountPrice,
      stock,
      rating: 4.7,
      review_count: 1,
      image_url: fileUrlFromMulter(req.file, "products"),
      is_featured: toBool(req.body.is_featured, false),
      is_trending: toBool(req.body.is_trending, false),
      is_available: toBool(req.body.is_available, true),
      created_at: ts,
      updated_at: ts,
    };
    db.products.push(row);
    return { row, cat };
  });

  res.status(201).json(formatProduct(created.row, created.cat));
});

const updateProduct = asyncHandler(async (req, res) => {
  const updated = await mutateDb((db) => {
    const p = db.products.find((x) => Number(x.id) === Number(req.params.id));
    if (!p) throw new AppError("Product not found.", 404);

    if (req.body.category !== undefined || req.body.category_id !== undefined) {
      p.category_id = Number(req.body.category || req.body.category_id);
    }
    if (req.body.name !== undefined) p.name = String(req.body.name).trim();
    if (req.body.brand !== undefined) p.brand = String(req.body.brand).trim();
    if (req.body.sku !== undefined) p.sku = String(req.body.sku).trim();
    if (req.body.description !== undefined) p.description = String(req.body.description).trim();
    if (req.body.price !== undefined) {
      const price = Number(req.body.price);
      if (!(price > 0)) throw new AppError("Price must be greater than zero.", 400);
      p.price = price;
    }
    if (req.body.discount_price !== undefined) {
      const d =
        req.body.discount_price === "" || req.body.discount_price === null
          ? null
          : Number(req.body.discount_price);
      if (d !== null && (d < 0 || d >= Number(p.price))) {
        throw new AppError("Discount price must be lower than regular price.", 400);
      }
      p.discount_price = d;
    }
    if (req.body.stock !== undefined) {
      const s = Number(req.body.stock);
      if (s < 0) throw new AppError("Stock cannot be negative.", 400);
      p.stock = s;
    }
    if (req.body.is_featured !== undefined) p.is_featured = toBool(req.body.is_featured);
    if (req.body.is_trending !== undefined) p.is_trending = toBool(req.body.is_trending);
    if (req.body.is_available !== undefined) p.is_available = toBool(req.body.is_available);
    if (req.file) p.image_url = fileUrlFromMulter(req.file, "products");
    p.updated_at = nowIso();

    const cat = db.product_categories.find((c) => Number(c.id) === Number(p.category_id));
    return { p, cat };
  });

  res.json(formatProduct(updated.p, updated.cat));
});

const deleteProduct = asyncHandler(async (req, res) => {
  await mutateDb((db) => {
    const idx = db.products.findIndex((p) => Number(p.id) === Number(req.params.id));
    if (idx === -1) throw new AppError("Product not found.", 404);
    db.products.splice(idx, 1);
  });
  res.json({ success: true, message: "Product deleted." });
});

module.exports = {
  listCategories,
  createCategory,
  deleteCategory,
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
