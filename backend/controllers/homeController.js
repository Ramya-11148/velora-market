const { readDb } = require("../data/db");
const { asyncHandler } = require("../middleware/errorHandler");
const {
  formatFoodCategory,
  formatFoodItem,
  formatProduct,
  formatProductCategory,
  formatRestaurant,
} = require("../models/serializers");

const getHomeFeed = asyncHandler(async (_req, res) => {
  const db = readDb();
  const pCatById = new Map(db.product_categories.map((c) => [Number(c.id), c]));
  const fCatById = new Map(db.food_categories.map((c) => [Number(c.id), c]));
  const restById = new Map(db.restaurants.map((r) => [Number(r.id), r]));

  const availProducts = db.products.filter((p) => p.is_available);
  const availRestaurants = db.restaurants.filter((r) => r.is_available);
  const availFood = db.food_items.filter(
    (f) => f.is_available && restById.get(Number(f.restaurant_id))?.is_available
  );

  const featured = availProducts
    .filter((p) => p.is_featured)
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 8);
  const trending = availProducts
    .filter((p) => p.is_trending)
    .sort((a, b) => Number(b.review_count) - Number(a.review_count))
    .slice(0, 8);
  const recent = [...availProducts]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 8);
  const offers = availProducts
    .filter((p) => p.discount_price !== null && Number(p.discount_price) > 0 && Number(p.discount_price) < Number(p.price))
    .slice(0, 6);

  const productCategories = db.product_categories
    .filter((c) => c.is_active)
    .map((c) =>
      formatProductCategory(
        c,
        availProducts.filter((p) => Number(p.category_id) === Number(c.id)).length
      )
    );
  const foodCategories = db.food_categories
    .filter((c) => c.is_active)
    .map((c) =>
      formatFoodCategory(
        c,
        availFood.filter((f) => Number(f.category_id) === Number(c.id)).length
      )
    );
  const popularRestaurants = availRestaurants
    .sort((a, b) => Number(b.is_popular) - Number(a.is_popular) || Number(b.rating) - Number(a.rating))
    .slice(0, 6)
    .map((r) =>
      formatRestaurant(
        r,
        availFood.filter((f) => Number(f.restaurant_id) === Number(r.id)).length
      )
    );
  const recommendedFood = availFood
    .filter((f) => f.is_recommended)
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, 8);

  res.json({
    featured_products: featured.map((p) => formatProduct(p, pCatById.get(Number(p.category_id)))),
    trending_products: trending.map((p) => formatProduct(p, pCatById.get(Number(p.category_id)))),
    recently_added_products: recent.map((p) => formatProduct(p, pCatById.get(Number(p.category_id)))),
    special_offers: offers.map((p) => formatProduct(p, pCatById.get(Number(p.category_id)))),
    product_categories: productCategories,
    food_categories: foodCategories,
    popular_restaurants: popularRestaurants,
    recommended_food_items: recommendedFood.map((f) =>
      formatFoodItem(f, restById.get(Number(f.restaurant_id)), fCatById.get(Number(f.category_id)))
    ),
    stats: {
      products_count: availProducts.length,
      restaurants_count: availRestaurants.length,
      food_items_count: availFood.length,
    },
  });
});

const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  if (!q) return res.json({ query: "", products: [], restaurants: [], food_items: [] });
  const db = readDb();
  const pCatById = new Map(db.product_categories.map((c) => [Number(c.id), c]));
  const fCatById = new Map(db.food_categories.map((c) => [Number(c.id), c]));
  const restById = new Map(db.restaurants.map((r) => [Number(r.id), r]));

  const products = db.products
    .filter((p) => p.is_available && `${p.name} ${p.description} ${p.brand} ${pCatById.get(Number(p.category_id))?.name || ""}`.toLowerCase().includes(q))
    .slice(0, 12)
    .map((p) => formatProduct(p, pCatById.get(Number(p.category_id))));

  const restaurants = db.restaurants
    .filter((r) => r.is_available && `${r.name} ${r.cuisine_type} ${r.location} ${r.description}`.toLowerCase().includes(q))
    .slice(0, 8)
    .map((r) => formatRestaurant(r, db.food_items.filter((f) => f.is_available && Number(f.restaurant_id) === Number(r.id)).length));

  const food_items = db.food_items
    .filter((f) => {
      const r = restById.get(Number(f.restaurant_id));
      const c = fCatById.get(Number(f.category_id));
      return f.is_available && r?.is_available && `${f.name} ${f.description} ${r.name} ${c?.name || ""}`.toLowerCase().includes(q);
    })
    .slice(0, 12)
    .map((f) => formatFoodItem(f, restById.get(Number(f.restaurant_id)), fCatById.get(Number(f.category_id))));

  res.json({ query: q, products, restaurants, food_items });
});

module.exports = { getHomeFeed, globalSearch };
