const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.resolve(__dirname);
const DB_PATH = path.join(DATA_DIR, "database.json");
const TMP_PATH = path.join(DATA_DIR, "database.tmp.json");

const EMPTY_DB = {
  meta: {
    version: 1,
    counters: {
      users: 0,
      addresses: 0,
      product_categories: 0,
      products: 0,
      restaurants: 0,
      food_categories: 0,
      food_items: 0,
      carts: 0,
      cart_items: 0,
      orders: 0,
      order_items: 0,
      password_reset_tokens: 0,
    },
  },
  users: [],
  addresses: [],
  product_categories: [],
  products: [],
  restaurants: [],
  food_categories: [],
  food_items: [],
  carts: [],
  cart_items: [],
  orders: [],
  order_items: [],
  password_reset_tokens: [],
  revoked_tokens: [],
};

// Simple in-process write lock so concurrent requests never clobber database.json
let writeQueue = Promise.resolve();

function ensureDbFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(EMPTY_DB, null, 2), "utf8");
  }
}

function readDb() {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed.meta || !parsed.meta.counters) {
      parsed.meta = JSON.parse(JSON.stringify(EMPTY_DB.meta));
    }
    for (const key of Object.keys(EMPTY_DB)) {
      if (key !== "meta" && !Array.isArray(parsed[key])) {
        parsed[key] = [];
      }
    }
    return parsed;
  } catch (err) {
    console.error("Failed to read database.json:", err.message);
    throw err;
  }
}

function writeDbSync(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const serialized = JSON.stringify(data, null, 2);
  try {
    fs.writeFileSync(TMP_PATH, serialized, "utf8");
    fs.renameSync(TMP_PATH, DB_PATH);
  } catch (err) {
    if (err.code === "EPERM" || err.code === "EBUSY" || err.code === "EACCES") {
      // OneDrive / Windows antivirus can briefly lock rename targets; fall back to direct write
      fs.writeFileSync(DB_PATH, serialized, "utf8");
      try {
        if (fs.existsSync(TMP_PATH)) fs.unlinkSync(TMP_PATH);
      } catch {
        // Ignore cleanup failure
      }
      return;
    }
    throw err;
  }
}

/**
 * Safely mutate database.json sequentially with atomic temp-file swap.
 */
function mutateDb(mutatorFn) {
  const job = writeQueue.then(async () => {
    const db = readDb();
    const result = await mutatorFn(db);
    writeDbSync(db);
    return result;
  });
  writeQueue = job.catch(() => {});
  return job;
}

function nextId(db, collection) {
  if (!db.meta.counters[collection]) {
    const maxExisting = (db[collection] || []).reduce(
      (max, item) => Math.max(max, Number(item.id || 0)),
      0
    );
    db.meta.counters[collection] = maxExisting;
  }
  db.meta.counters[collection] += 1;
  return db.meta.counters[collection];
}

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function uniqueSlug(list, text, options = {}) {
  const base = slugify(text) || "item";
  let candidate = base;
  let counter = 1;
  while (
    list.some(
      (item) =>
        item.slug === candidate &&
        (!options.restaurant_id || Number(item.restaurant_id) === Number(options.restaurant_id)) &&
        (!options.excludeId || Number(item.id) !== Number(options.excludeId))
    )
  ) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function generateOrderNumber() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `VLR-${y}${m}${day}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

function roundMoney(n) {
  return Number(Number(n || 0).toFixed(2));
}

function effectivePrice(price, discountPrice) {
  const p = Number(price || 0);
  const d =
    discountPrice !== null && discountPrice !== undefined && discountPrice !== ""
      ? Number(discountPrice)
      : null;
  if (d !== null && d > 0 && d < p) return roundMoney(d);
  return roundMoney(p);
}

function discountPercent(price, discountPrice) {
  const p = Number(price || 0);
  const d =
    discountPrice !== null && discountPrice !== undefined && discountPrice !== ""
      ? Number(discountPrice)
      : null;
  if (d !== null && d > 0 && d < p && p > 0) {
    return Math.round(((p - d) / p) * 100);
  }
  return 0;
}

function toBool(v, fallback = false) {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true" || v === "True") return true;
  if (v === 0 || v === "0" || v === "false" || v === "False") return false;
  return fallback;
}

function nowIso() {
  return new Date().toISOString();
}

module.exports = {
  DB_PATH,
  readDb,
  mutateDb,
  writeDbSync,
  nextId,
  slugify,
  uniqueSlug,
  generateOrderNumber,
  roundMoney,
  effectivePrice,
  discountPercent,
  toBool,
  nowIso,
};
