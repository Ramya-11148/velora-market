const express = require("express");
const ctrl = require("../controllers/adminController");
const { authenticateAdmin } = require("../middleware/auth");
const { mutateDb, nowIso } = require("../data/db");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { issueAdminToken, verifyAdminCredentials } = require("../services/adminAuthService");

const router = express.Router();

// Public Admin Login endpoint (uses bcrypt-hashed ADMIN_PASSWORD from backend/.env)
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const result = await verifyAdminCredentials(req.body.email, req.body.password);
    if (!result.ok) {
      throw new AppError(result.error, result.status);
    }
    const { token } = issueAdminToken(result.admin);
    res.json({
      success: true,
      message: "Signed in to Velora Admin Portal.",
      token,
      admin: result.admin,
    });
  })
);

// All routes below require a valid, non-revoked admin JWT with admin role & scope
router.use(...authenticateAdmin);

router.get("/me", (req, res) => {
  res.json({ success: true, admin: req.adminUser });
});

router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const jti = req.tokenPayload?.jti;
    if (jti) {
      await mutateDb((db) => {
        if (!db.revoked_tokens.some((t) => t.jti === jti)) {
          db.revoked_tokens.push({ jti, type: "admin", created_at: nowIso() });
        }
        if (db.revoked_tokens.length > 500) {
          db.revoked_tokens = db.revoked_tokens.slice(-500);
        }
      });
    }
    res.json({ success: true, message: "Admin logged out successfully." });
  })
);

router.get("/dashboard", ctrl.getDashboardStats);
router.get("/users", ctrl.listUsers);
router.get("/users/:id", ctrl.getUserDetail);
router.put("/users/:id", ctrl.updateUser);
router.patch("/users/:id", ctrl.updateUser);

router.get("/orders", ctrl.listAllOrders);
router.put("/orders/:id/status", ctrl.updateOrderStatus);
router.patch("/orders/:id/status", ctrl.updateOrderStatus);

module.exports = router;
