const path = require("path");
const express = require("express");
const cors = require("cors");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");
const homeCtrl = require("./controllers/homeController");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const restaurantRoutes = require("./routes/restaurantRoutes");
const foodRoutes = require("./routes/foodRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const currencyRoutes = require("./routes/currencyRoutes");

const app = express();

const allowedOrigins = (
  process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Static image uploads served cleanly
app.use("/uploads", express.static(path.resolve(__dirname, "uploads")));

// Health endpoint
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    service: "Velora Express API (JSON Database)",
    status: "ok",
  });
});

// Storefront home & global search
app.get("/api/home", homeCtrl.getHomeFeed);
app.get("/api/search", homeCtrl.globalSearch);

// Feature routers
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/currency", currencyRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
