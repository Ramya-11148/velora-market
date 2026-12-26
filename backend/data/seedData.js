require("dotenv").config();
const bcrypt = require("bcryptjs");
const { readDb, writeDbSync, nextId, slugify, nowIso } = require("./db");

async function ensureSeedData({ force = false } = {}) {
  const db = readDb();

  if (!force && db.products.length > 0 && db.restaurants.length > 0 && db.users.length > 0) {
    return false;
  }

  const ts = nowIso();
  const customerHash = await bcrypt.hash("Customer@123", 10);

  // Clear if force seeding
  if (force) {
    for (const k of [
      "users",
      "addresses",
      "product_categories",
      "products",
      "restaurants",
      "food_categories",
      "food_items",
      "carts",
      "cart_items",
      "orders",
      "order_items",
      "password_reset_tokens",
      "revoked_tokens",
    ]) {
      db[k] = [];
      db.meta.counters[k] = 0;
    }
  }

  // 1. Customer Users (Admin auth is configured securely via backend/.env with bcrypt + JWT)
  const mayaId = nextId(db, "users");
  db.users.push({
    id: mayaId,
    full_name: "Maya Sharma",
    email: "maya@example.com",
    phone_number: "+91 98450 22334",
    password_hash: customerHash,
    role: "customer",
    is_active: true,
    address: "42 Maplewood Avenue, Indiranagar, Bengaluru 560038",
    bio: "Design lover and weekend foodie.",
    avatar_url: null,
    last_login: null,
    created_at: ts,
    updated_at: ts,
  });

  db.addresses.push({
    id: nextId(db, "addresses"),
    user_id: mayaId,
    label: "Home",
    recipient_name: "Maya Sharma",
    phone_number: "+91 98450 22334",
    street_address: "42 Maplewood Avenue, Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560038",
    country: "India",
    is_default: true,
    created_at: ts,
    updated_at: ts,
  });

  const arjunId = nextId(db, "users");
  db.users.push({
    id: arjunId,
    full_name: "Arjun Mehta",
    email: "arjun@example.com",
    phone_number: "+91 98111 77889",
    password_hash: customerHash,
    role: "customer",
    is_active: true,
    address: "18 Parkview Heights, Koramangala, Bengaluru 560034",
    bio: "",
    avatar_url: null,
    last_login: null,
    created_at: ts,
    updated_at: ts,
  });

  // 2. Product Categories
  const catDefs = [
    ["Electronics", "Audio, smart devices, and everyday tech essentials.", "Cpu", "/uploads/product_categories/electronics.jpg"],
    ["Home & Living", "Minimal ceramics, lamps, textiles, and calm interiors.", "Home", "/uploads/product_categories/home-living.jpg"],
    ["Fashion & Style", "Timeless apparel, structured bags, and everyday wear.", "ShoppingBag", "/uploads/product_categories/fashion-style.jpg"],
    ["Kitchen Appliances", "Barista gear, precision kettles, and chef-grade tools.", "Coffee", "/uploads/product_categories/kitchen-appliances.jpg"],
    ["Beauty & Wellness", "Botanical skincare, oils, and mindful daily rituals.", "Sparkles", "/uploads/product_categories/beauty-wellness.jpg"],
    ["Sports & Outdoors", "Durable gear for training, hiking, and travel.", "Compass", "/uploads/product_categories/sports-outdoors.jpg"],
  ];
  const catMap = {};
  for (const [name, description, icon, image_url] of catDefs) {
    const id = nextId(db, "product_categories");
    db.product_categories.push({
      id,
      name,
      slug: slugify(name),
      description,
      icon,
      image_url,
      is_active: true,
      created_at: ts,
      updated_at: ts,
    });
    catMap[name] = id;
  }

  // 3. Products
  const prodDefs = [
    ["Aura ANC Wireless Headphones", "Electronics", "SoundCraft", "SC-ANC-101", "Adaptive noise-cancelling over-ear headphones with 42-hour battery life, plush memory-foam cushions, and crisp spatial acoustics.", 189.0, 149.0, 34, 4.8, 412, "/uploads/products/headphones.jpg", true, true],
    ["Lumen Minimal Desk Lamp", "Home & Living", "NordicForm", "NF-LMP-204", "Matte anodized aluminum desk lamp with stepless warm-to-cool dimming, weighted brass base, and flicker-free LEDs.", 84.0, 68.0, 22, 4.7, 185, "/uploads/products/desk_lamp.jpg", true, false],
    ["Artisan Pour-Over Coffee Maker", "Kitchen Appliances", "KintoLab", "KL-PO-309", "Borosilicate glass carafe paired with a precision stainless micro-filter cone and walnut heat-shield collar.", 62.0, null, 40, 4.9, 294, "/uploads/products/pour_over.jpg", true, true],
    ["Merino Knit Weekender Tote", "Fashion & Style", "Atelier Nine", "AN-TOT-412", "Spacious water-resistant canvas and leather tote with padded laptop sleeve and hidden passport pocket.", 128.0, 99.0, 18, 4.6, 137, "/uploads/products/tote_bag.jpg", true, false],
    ["Botanical Glow Serum Set", "Beauty & Wellness", "Verdant Skin", "VS-SER-501", "Cold-pressed vitamin C, rosehip, and hyaluronic acid duo for radiant, hydrated skin.", 72.0, 58.0, 48, 4.8, 321, "/uploads/products/skincare_set.jpg", true, true],
    ["AeroPulse Smart Watch SE", "Electronics", "PulseTech", "PT-SW-108", "Ultralight sapphire-glass smartwatch tracking sleep stages, VO2 max, HRV, and GPS routes with 7-day charge.", 249.0, 199.0, 16, 4.7, 268, "/uploads/products/smartwatch.jpg", true, true],
    ["Stoneware Espresso Cup Quartet", "Home & Living", "Kiln & Clay", "KC-CUP-219", "Four hand-glazed reactive stoneware espresso cups fired for natural warmth retention.", 48.0, null, 55, 4.8, 96, "/uploads/products/espresso_cups.jpg", false, false],
    ["Chef's Precision Gooseneck Kettle", "Kitchen Appliances", "KintoLab", "KL-KT-315", "Variable-temperature electric gooseneck kettle with PID stability and ergonomic handle.", 119.0, 94.0, 12, 4.9, 214, "/uploads/products/kettle.jpg", true, true],
    ["Organic Linen Throw Blanket", "Home & Living", "CalmWeave", "CW-THR-225", "Pre-washed Belgian flax linen throw featuring breathable drape and earthy oat tones.", 96.0, null, 29, 4.6, 112, "/uploads/products/linen_throw.jpg", false, true],
    ["TrailGrip Insulated Flask 1L", "Sports & Outdoors", "RidgeGear", "RG-FLK-602", "Triple-wall copper-vacuum stainless bottle keeping drinks icy 36 hours or hot 18 hours.", 44.0, 35.0, 64, 4.8, 408, "/uploads/products/flask.jpg", false, true],
    ["Classic Polarized Aviator Frames", "Fashion & Style", "Solis Studio", "SS-SUN-418", "Titanium-frame polarized sunglasses with UV400 lenses and protective vegan leather case.", 110.0, 85.0, 25, 4.5, 89, "/uploads/products/sunglasses.jpg", false, false],
    ["Acoustic Portable Mini Speaker", "Electronics", "SoundCraft", "SC-SPK-115", "Pocket-sized IP67 waterproof speaker delivering warm 360-degree stereo sound.", 79.0, null, 31, 4.7, 174, "/uploads/products/speaker.jpg", false, true],
    ["Cedarwood & Sage Reed Diffuser", "Beauty & Wellness", "Verdant Skin", "VS-DIF-514", "Slow-release natural botanical diffuser housed in frosted amber glass lasting 16 weeks.", 38.0, null, 7, 4.6, 63, "/uploads/products/diffuser.jpg", false, false],
    ["CarbonCore Training Mat", "Sports & Outdoors", "RidgeGear", "RG-MAT-610", "High-density 6mm closed-cell cork and rubber yoga mat offering superior grip.", 68.0, 54.0, 27, 4.7, 142, "/uploads/products/yoga_mat.jpg", true, false],
    ["Cast Iron Artisan Dutch Oven", "Kitchen Appliances", "HearthCraft", "HC-DO-328", "Enamel-coated 4.5-quart heavy cast iron Dutch oven ideal for sourdough and slow curries.", 158.0, 129.0, 9, 4.9, 256, "/uploads/products/dutch_oven.jpg", false, true],
    ["Cashmere Blend Travel Scarf", "Fashion & Style", "Atelier Nine", "AN-SCF-429", "Feather-soft oversized wrap knitted from sustainably sourced wool and cashmere.", 92.0, null, 19, 4.8, 78, "/uploads/products/scarf.jpg", false, false],
  ];
  const prodMap = {};
  for (const [name, catName, brand, sku, description, price, discount_price, stock, rating, review_count, image_url, is_featured, is_trending] of prodDefs) {
    const id = nextId(db, "products");
    const prod = {
      id,
      category_id: catMap[catName],
      name,
      slug: slugify(name),
      brand,
      sku,
      description,
      price,
      discount_price,
      stock,
      rating,
      review_count,
      image_url,
      is_featured,
      is_trending,
      is_available: true,
      created_at: ts,
      updated_at: ts,
    };
    db.products.push(prod);
    prodMap[sku] = prod;
  }

  // 4. Food Categories
  const fcDefs = [
    ["Artisan Pizza", "Wood-fired sourdough pies and seasonal toppings."],
    ["Indian Classics", "Slow-simmered curries, tandoor plates, and fragrant biryanis."],
    ["Asian Bowls", "Hand-pulled noodles, ramen, and crisp teriyaki bowls."],
    ["Burgers & Grill", "Dry-aged smash burgers, brioche melts, and craft fries."],
    ["Desserts & Drinks", "House-made gelato, tiramisu, and botanical coolers."],
  ];
  const fcMap = {};
  for (const [name, description] of fcDefs) {
    const id = nextId(db, "food_categories");
    db.food_categories.push({
      id,
      name,
      slug: slugify(name),
      description,
      is_active: true,
      created_at: ts,
      updated_at: ts,
    });
    fcMap[name] = id;
  }

  // 5. Restaurants
  const restDefs = [
    ["Napoli Woodfire", "Italian & Wood-Fired Pizza", "72-hour naturally leavened sourdough pizzas blistered in our stone oven with San Marzano tomatoes and buffalo mozzarella.", "Indiranagar, Bengaluru", "100 Feet Road, Indiranagar", "+91 80 4411 2201", "hello@napoliwoodfire.local", 4.8, 542, "11:00", "23:00", 2.49, 28, "/uploads/restaurants/napoli.jpg", true],
    ["Saffron Hearth", "Modern Indian Kitchen", "Heirloom regional recipes elevated with smoky charcoal tandoor finishes and freshly ground spices.", "Koramangala, Bengaluru", "80 Feet Road, 4th Block, Koramangala", "+91 80 4411 2202", "orders@saffronhearth.local", 4.9, 688, "11:30", "23:30", 2.99, 32, "/uploads/restaurants/saffron.jpg", true],
    ["Zen Bowl Kitchen", "Japanese & Pan-Asian", "Umami-rich ramen broths simmered 18 hours, crispy rice bowls, and handmade gyoza crafted daily.", "Lavelle Road, Bengaluru", "24 Lavelle Road, Central District", "+91 80 4411 2203", "table@zenbowl.local", 4.7, 419, "12:00", "22:30", 1.99, 25, "/uploads/restaurants/zenbowl.jpg", true],
    ["Smash & Ember", "Gourmet Burgers & Grill", "Lacy-edged prime smash burgers tucked inside toasted potato brioche with smoked aioli and rosemary fries.", "Church Street, Bengaluru", "11 Church Street, Shanthala Nagar", "+91 80 4411 2204", "grill@smashember.local", 4.6, 356, "11:00", "23:59", 2.49, 22, "/uploads/restaurants/smash_ember.jpg", true],
  ];
  const restMap = {};
  for (const [name, cuisine_type, description, location, address, phone, email, rating, review_count, opening_time, closing_time, delivery_fee, estimated_delivery_minutes, image_url, is_popular] of restDefs) {
    const id = nextId(db, "restaurants");
    const rest = {
      id,
      name,
      slug: slugify(name),
      description,
      cuisine_type,
      image_url,
      location,
      address,
      phone,
      email,
      rating,
      review_count,
      opening_time,
      closing_time,
      delivery_fee,
      estimated_delivery_minutes,
      is_open: true,
      is_popular,
      is_available: true,
      created_at: ts,
      updated_at: ts,
    };
    db.restaurants.push(rest);
    restMap[name] = rest;
  }

  // 6. Food Items
  const foodDefs = [
    ["Napoli Woodfire", "Artisan Pizza", "Margherita Classica DOP", "Crushed San Marzano tomato sauce, fior di latte mozzarella, sweet basil, and Sicilian olive oil.", 14.5, 12.5, 4.9, 18, true, false, true, "/uploads/food_items/margherita.jpg"],
    ["Napoli Woodfire", "Artisan Pizza", "Truffle Mushroom Bianco", "Roasted cremini and shiitake mushrooms, thyme ricotta cream, and black truffle drizzle.", 17.5, null, 4.8, 20, true, false, true, "/uploads/food_items/truffle_pizza.jpg"],
    ["Napoli Woodfire", "Artisan Pizza", "Diavola Pepperoni Crunch", "Crispy spicy salami cups, smoked provolone, and charred chili honey over sourdough crust.", 18.0, null, 4.7, 19, false, true, false, "/uploads/food_items/diavola.jpg"],
    ["Napoli Woodfire", "Desserts & Drinks", "Espresso Mascarpone Tiramisu", "Ladyfingers steeped in dark espresso with whipped mascarpone mousse and cocoa dusting.", 8.5, null, 4.9, 10, true, false, true, "/uploads/food_items/tiramisu.jpg"],
    ["Napoli Woodfire", "Desserts & Drinks", "Blood Orange Spritz", "Chilled sparkling blood orange citrus cooler garnished with rosemary sprig.", 5.5, null, 4.6, 5, true, false, false, "/uploads/food_items/spritz.jpg"],
    ["Saffron Hearth", "Indian Classics", "Old Delhi Butter Chicken", "Charcoal-roasted chicken in velvety heirloom tomato-cashew makhani gravy.", 16.5, 14.5, 4.9, 24, false, false, true, "/uploads/food_items/butter_chicken.jpg"],
    ["Saffron Hearth", "Indian Classics", "Smoked Paneer Tikka Masala", "Cottage cheese cubes marinated in hung curd and Kashmiri spices in spiced masala.", 15.0, null, 4.8, 22, true, true, true, "/uploads/food_items/paneer_tikka.jpg"],
    ["Saffron Hearth", "Indian Classics", "Hyderabadi Dum Biryani", "Aged basmati rice slow-steamed beneath saffron milk, caramelized shallots, and mint.", 17.0, null, 4.9, 28, false, true, true, "/uploads/food_items/biryani.jpg"],
    ["Saffron Hearth", "Indian Classics", "Charred Garlic Butter Naan", "Clay-tandoor leavened flatbread brushed with roasted garlic herb ghee.", 4.5, null, 4.7, 12, true, false, false, "/uploads/food_items/garlic_naan.jpg"],
    ["Saffron Hearth", "Desserts & Drinks", "Alphonso Mango Lassi", "Silky probiotic yogurt blended with sweet Alphonso mango puree and cardamom.", 6.0, null, 4.8, 6, true, false, false, "/uploads/food_items/mango_lassi.jpg"],
    ["Zen Bowl Kitchen", "Asian Bowls", "Miso Tonkotsu Ramen", "Rich sesame-miso broth crowned with jammy soy egg, bamboo shoots, charred corn, and noodles.", 16.0, 13.99, 4.9, 20, false, false, true, "/uploads/food_items/ramen.jpg"],
    ["Zen Bowl Kitchen", "Asian Bowls", "Crispy Tofu Teriyaki Bowl", "Golden sesame tofu glazed in ginger teriyaki over jasmine rice, edamame, and avocado.", 14.0, null, 4.7, 16, true, false, true, "/uploads/food_items/tofu_bowl.jpg"],
    ["Zen Bowl Kitchen", "Asian Bowls", "Spicy Dan Dan Noodles", "Hand-pulled noodles tossed in Sichuan chili oil, toasted sesame paste, and bok choy.", 15.5, null, 4.8, 18, true, true, false, "/uploads/food_items/dan_dan.jpg"],
    ["Zen Bowl Kitchen", "Asian Bowls", "Pan-Seared Edamame Gyoza", "Six crisp-bottomed vegetable dumplings served with citrus ponzu dipping sauce.", 9.0, null, 4.6, 14, true, false, false, "/uploads/food_items/gyoza.jpg"],
    ["Zen Bowl Kitchen", "Desserts & Drinks", "Yuzu Matcha Iced Latte", "Ceremonial Uji matcha whisked cold over oat milk with bright Japanese yuzu citrus.", 6.5, null, 4.8, 5, true, false, false, "/uploads/food_items/matcha.jpg"],
    ["Smash & Ember", "Burgers & Grill", "Double Ember Smash Burger", "Two crispy seared patties, aged cheddar, caramelized onions, and smoky ember sauce on brioche.", 14.0, 11.99, 4.8, 16, false, false, true, "/uploads/food_items/smash_burger.jpg"],
    ["Smash & Ember", "Burgers & Grill", "Crispy Mushroom Brioche Melt", "Panko-crusted portobello cap with Swiss cheese, arugula, and garlic herb aioli.", 12.5, null, 4.6, 15, true, false, false, "/uploads/food_items/mushroom_burger.jpg"],
    ["Smash & Ember", "Burgers & Grill", "Nashville Hot Chicken Crunch", "Buttermilk fried chicken tossed in cayenne glaze with crisp slaw and cool ranch.", 14.5, null, 4.8, 17, false, true, true, "/uploads/food_items/hot_chicken.jpg"],
    ["Smash & Ember", "Burgers & Grill", "Rosemary Truffle Fries", "Double-cooked hand-cut fries tumbled in sea salt, rosemary, and truffle oil.", 6.5, null, 4.7, 10, true, false, false, "/uploads/food_items/fries.jpg"],
    ["Smash & Ember", "Desserts & Drinks", "Salted Caramel Thick Shake", "Hand-spun Madagascar vanilla custard swirled with sea salt burnt-sugar caramel.", 7.0, null, 4.9, 7, true, false, false, "/uploads/food_items/shake.jpg"],
  ];
  const foodMap = {};
  for (const [rName, cName, name, description, price, discount_price, rating, prep_time_minutes, is_veg, is_spicy, is_recommended, image_url] of foodDefs) {
    const id = nextId(db, "food_items");
    const item = {
      id,
      restaurant_id: restMap[rName].id,
      category_id: fcMap[cName],
      name,
      slug: slugify(name),
      description,
      price,
      discount_price,
      image_url,
      rating,
      prep_time_minutes,
      is_veg,
      is_spicy,
      is_recommended,
      is_available: true,
      created_at: ts,
      updated_at: ts,
    };
    db.food_items.push(item);
    foodMap[name] = item;
  }

  // 7. Sample Orders
  const o1Id = nextId(db, "orders");
  db.orders.push({
    id: o1Id,
    order_number: "VLR-20261226-1001",
    user_id: mayaId,
    order_type: "product",
    restaurant_id: null,
    customer_name: "Maya Sharma",
    phone_number: "+91 98450 22334",
    delivery_address: "42 Maplewood Avenue, Indiranagar, Bengaluru 560038",
    order_notes: "Leave at reception desk.",
    subtotal: 211.0,
    delivery_fee: 0.0,
    total_amount: 211.0,
    payment_method: "Cash on Delivery",
    status: "Delivered",
    created_at: ts,
    updated_at: ts,
  });
  db.order_items.push(
    {
      id: nextId(db, "order_items"),
      order_id: o1Id,
      item_type: "product",
      product_id: prodMap["SC-ANC-101"].id,
      food_item_id: null,
      restaurant_id: null,
      item_name: "Aura ANC Wireless Headphones",
      item_subtitle: "Electronics",
      item_image_url: "/uploads/products/headphones.jpg",
      unit_price: 149.0,
      quantity: 1,
      line_total: 149.0,
    },
    {
      id: nextId(db, "order_items"),
      order_id: o1Id,
      item_type: "product",
      product_id: prodMap["KL-PO-309"].id,
      food_item_id: null,
      restaurant_id: null,
      item_name: "Artisan Pour-Over Coffee Maker",
      item_subtitle: "Kitchen Appliances",
      item_image_url: "/uploads/products/pour_over.jpg",
      unit_price: 62.0,
      quantity: 1,
      line_total: 62.0,
    }
  );

  const napoli = restMap["Napoli Woodfire"];
  const o2Id = nextId(db, "orders");
  db.orders.push({
    id: o2Id,
    order_number: "VLR-20261226-1002",
    user_id: arjunId,
    order_type: "restaurant",
    restaurant_id: napoli.id,
    customer_name: "Arjun Mehta",
    phone_number: "+91 98111 77889",
    delivery_address: "18 Parkview Heights, Koramangala, Bengaluru 560034",
    order_notes: "Extra chili flakes please.",
    subtotal: 33.5,
    delivery_fee: napoli.delivery_fee,
    total_amount: Number((33.5 + napoli.delivery_fee).toFixed(2)),
    payment_method: "Cash on Delivery",
    status: "Preparing",
    created_at: ts,
    updated_at: ts,
  });
  db.order_items.push(
    {
      id: nextId(db, "order_items"),
      order_id: o2Id,
      item_type: "food",
      product_id: null,
      food_item_id: foodMap["Margherita Classica DOP"].id,
      restaurant_id: napoli.id,
      item_name: "Margherita Classica DOP",
      item_subtitle: "Napoli Woodfire",
      item_image_url: "/uploads/food_items/margherita.jpg",
      unit_price: 12.5,
      quantity: 2,
      line_total: 25.0,
    },
    {
      id: nextId(db, "order_items"),
      order_id: o2Id,
      item_type: "food",
      product_id: null,
      food_item_id: foodMap["Espresso Mascarpone Tiramisu"].id,
      restaurant_id: napoli.id,
      item_name: "Espresso Mascarpone Tiramisu",
      item_subtitle: "Napoli Woodfire",
      item_image_url: "/uploads/food_items/tiramisu.jpg",
      unit_price: 8.5,
      quantity: 1,
      line_total: 8.5,
    }
  );

  writeDbSync(db);
  return true;
}

if (require.main === module) {
  ensureSeedData({ force: process.argv.includes("--force") })
    .then((seeded) => {
      console.log(
        seeded
          ? "Seeded backend/data/database.json successfully!"
          : "database.json already has data. Pass --force to reset."
      );
      console.log("Admin Auth: Configured via backend/.env (bcrypt + JWT) at /admin/login");
      console.log("Customer:   maya@example.com / Customer@123");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}

module.exports = { ensureSeedData };
