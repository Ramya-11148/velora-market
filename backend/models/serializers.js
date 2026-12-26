const { effectivePrice, discountPercent, roundMoney } = require("../data/db");

function formatUser(u, extra = {}) {
  if (!u) return null;
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone_number: u.phone_number || "",
    role: u.role,
    is_admin: u.role === "admin",
    is_active: Boolean(u.is_active),
    address: u.address || "",
    profile: {
      avatar: u.avatar_url || null,
      address: u.address || "",
      bio: u.bio || "",
    },
    order_count: extra.order_count,
    last_login: u.last_login || null,
    created_at: u.created_at,
    updated_at: u.updated_at,
  };
}

function formatProductCategory(cat, productCount = 0) {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description || "",
    icon: cat.icon || "Package",
    image: cat.image_url || null,
    is_active: Boolean(cat.is_active),
    product_count: Number(productCount),
    created_at: cat.created_at,
    updated_at: cat.updated_at,
  };
}

function formatProduct(p, cat) {
  const price = roundMoney(p.price);
  const disc =
    p.discount_price !== null && p.discount_price !== undefined ? roundMoney(p.discount_price) : null;
  return {
    id: p.id,
    category: p.category_id,
    category_id: p.category_id,
    category_name: cat ? cat.name : "",
    category_slug: cat ? cat.slug : "",
    name: p.name,
    slug: p.slug,
    brand: p.brand || "",
    sku: p.sku || "",
    description: p.description || "",
    price: price.toFixed(2),
    discount_price: disc !== null ? disc.toFixed(2) : null,
    effective_price: effectivePrice(price, disc).toFixed(2),
    discount_percent: discountPercent(price, disc),
    stock: Number(p.stock || 0),
    in_stock: Boolean(p.is_available) && Number(p.stock || 0) > 0,
    rating: Number(p.rating || 4.5).toFixed(2),
    review_count: Number(p.review_count || 0),
    image: p.image_url || null,
    is_featured: Boolean(p.is_featured),
    is_trending: Boolean(p.is_trending),
    is_available: Boolean(p.is_available),
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

function formatFoodCategory(cat, itemCount = 0) {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description || "",
    is_active: Boolean(cat.is_active),
    item_count: Number(itemCount),
    created_at: cat.created_at,
    updated_at: cat.updated_at,
  };
}

function formatRestaurant(r, menuCount = 0) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description || "",
    cuisine_type: r.cuisine_type || "",
    image: r.image_url || null,
    location: r.location || "",
    address: r.address || "",
    phone: r.phone || "",
    email: r.email || "",
    rating: Number(r.rating || 4.5).toFixed(2),
    review_count: Number(r.review_count || 0),
    opening_time: r.opening_time || "11:00",
    closing_time: r.closing_time || "23:00",
    delivery_fee: roundMoney(r.delivery_fee).toFixed(2),
    estimated_delivery_minutes: Number(r.estimated_delivery_minutes || 30),
    is_open: Boolean(r.is_open),
    is_popular: Boolean(r.is_popular),
    is_available: Boolean(r.is_available),
    menu_count: Number(menuCount),
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function formatFoodItem(f, rest, cat) {
  const price = roundMoney(f.price);
  const disc =
    f.discount_price !== null && f.discount_price !== undefined ? roundMoney(f.discount_price) : null;
  return {
    id: f.id,
    restaurant: f.restaurant_id,
    restaurant_id: f.restaurant_id,
    restaurant_name: rest ? rest.name : "",
    restaurant_is_open: rest ? Boolean(rest.is_open) : true,
    restaurant_is_available: rest ? Boolean(rest.is_available) : true,
    category: f.category_id,
    category_id: f.category_id,
    category_name: cat ? cat.name : "",
    category_slug: cat ? cat.slug : "",
    name: f.name,
    slug: f.slug,
    description: f.description || "",
    price: price.toFixed(2),
    discount_price: disc !== null ? disc.toFixed(2) : null,
    effective_price: effectivePrice(price, disc).toFixed(2),
    discount_percent: discountPercent(price, disc),
    image: f.image_url || null,
    rating: Number(f.rating || 4.6).toFixed(2),
    prep_time_minutes: Number(f.prep_time_minutes || 20),
    is_veg: Boolean(f.is_veg),
    is_spicy: Boolean(f.is_spicy),
    is_recommended: Boolean(f.is_recommended),
    is_available: Boolean(f.is_available),
    created_at: f.created_at,
    updated_at: f.updated_at,
  };
}

function formatOrder(o, db) {
  const user = db.users.find((u) => Number(u.id) === Number(o.user_id));
  const rest = o.restaurant_id
    ? db.restaurants.find((r) => Number(r.id) === Number(o.restaurant_id))
    : null;
  const items = db.order_items
    .filter((i) => Number(i.order_id) === Number(o.id))
    .map((i) => {
      const iRest = i.restaurant_id
        ? db.restaurants.find((r) => Number(r.id) === Number(i.restaurant_id))
        : null;
      return {
        id: i.id,
        item_type: i.item_type,
        product: i.product_id,
        food_item: i.food_item_id,
        restaurant: i.restaurant_id,
        restaurant_name: iRest ? iRest.name : null,
        item_name: i.item_name,
        item_subtitle: i.item_subtitle || "",
        item_image_url: i.item_image_url || "",
        original_unit_price: roundMoney(i.original_unit_price ?? i.unit_price).toFixed(2),
        unit_price: roundMoney(i.unit_price).toFixed(2),
        quantity: Number(i.quantity),
        line_total: roundMoney(i.line_total).toFixed(2),
        currency_code: i.currency_code || o.currency_code || "USD",
        exchange_rate_used: Number(i.exchange_rate_used ?? o.exchange_rate_used ?? 1),
        display_unit_price:
          i.display_unit_price !== undefined ? roundMoney(i.display_unit_price).toFixed(2) : null,
        display_line_total:
          i.display_line_total !== undefined ? roundMoney(i.display_line_total).toFixed(2) : null,
      };
    });

  return {
    id: o.id,
    order_number: o.order_number,
    user: o.user_id,
    user_email: user ? user.email : "",
    order_type: o.order_type,
    restaurant: o.restaurant_id,
    restaurant_name: rest ? rest.name : null,
    customer_name: o.customer_name,
    phone_number: o.phone_number,
    delivery_address: o.delivery_address,
    order_notes: o.order_notes || "",
    base_currency: o.base_currency || "USD",
    country_code: o.country_code || null,
    currency_code: o.currency_code || "USD",
    order_currency: o.order_currency || o.currency_code || "USD",
    exchange_rate_used: Number(o.exchange_rate_used ?? 1),
    subtotal: roundMoney(o.subtotal).toFixed(2),
    delivery_fee: roundMoney(o.delivery_fee).toFixed(2),
    total_amount: roundMoney(o.total_amount).toFixed(2),
    display_subtotal:
      o.display_subtotal !== undefined ? roundMoney(o.display_subtotal).toFixed(2) : null,
    display_delivery_fee:
      o.display_delivery_fee !== undefined ? roundMoney(o.display_delivery_fee).toFixed(2) : null,
    display_total_amount:
      o.display_total_amount !== undefined ? roundMoney(o.display_total_amount).toFixed(2) : null,
    payment_method: o.payment_method,
    status: o.status,
    item_count: items.reduce((s, x) => s + x.quantity, 0),
    items,
    created_at: o.created_at,
    updated_at: o.updated_at,
  };
}

module.exports = {
  formatUser,
  formatProductCategory,
  formatProduct,
  formatFoodCategory,
  formatRestaurant,
  formatFoodItem,
  formatOrder,
};
