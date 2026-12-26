const jwt = require("jsonwebtoken");
const { readDb } = require("../data/db");
const { ADMIN_TOKEN_SCOPE, getJwtSecret } = require("../services/adminAuthService");

/**
 * Customer authentication middleware (existing JWT + JSON database — untouched).
 */
function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, error: "Authentication required. Please sign in." });
    }
    const token = authHeader.slice(7).trim();
    const payload = jwt.verify(token, getJwtSecret());

    if (payload.scope === ADMIN_TOKEN_SCOPE) {
      return res.status(403).json({
        success: false,
        error: "Administrator tokens cannot be used on customer endpoints.",
      });
    }

    const db = readDb();

    if (payload.jti && db.revoked_tokens.some((t) => t.jti === payload.jti)) {
      return res.status(401).json({ success: false, error: "Session has been logged out. Please sign in again." });
    }

    const user = db.users.find((u) => Number(u.id) === Number(payload.sub));
    if (!user) {
      return res.status(401).json({ success: false, error: "Account not found." });
    }
    if (!user.is_active) {
      return res.status(403).json({ success: false, error: "Your account has been deactivated." });
    }
    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        error: "Administrator accounts must sign in at /admin/login.",
      });
    }

    req.user = user;
    req.tokenPayload = payload;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error:
        err.name === "TokenExpiredError"
          ? "Session expired. Please sign in again."
          : "Invalid authentication token.",
    });
  }
}

/**
 * Admin JWT authentication middleware — verifies signature, expiration, and revocation list.
 */
function authenticateAdminToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "Administrator authentication required. Please sign in at /admin/login.",
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ success: false, error: "Admin token is missing." });
    }

    const payload = jwt.verify(token, getJwtSecret());
    const db = readDb();

    if (payload.jti && db.revoked_tokens.some((t) => t.jti === payload.jti)) {
      return res.status(401).json({
        success: false,
        error: "Admin session has been logged out. Please sign in again.",
      });
    }

    req.tokenPayload = payload;
    req.adminUser = {
      id: payload.sub,
      email: payload.email,
      full_name: payload.full_name || "Store Administrator",
      role: payload.role,
      scope: payload.scope,
      is_admin: payload.role === "admin" && payload.scope === ADMIN_TOKEN_SCOPE,
    };
    req.user = req.adminUser;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error:
        err.name === "TokenExpiredError"
          ? "Admin session expired. Please sign in again."
          : "Invalid administrator token.",
    });
  }
}

/**
 * Admin authorization middleware — ensures token holds the dedicated admin role & scope.
 */
function requireAdminRole(req, res, next) {
  const payload = req.tokenPayload;
  if (!payload || payload.role !== "admin" || payload.scope !== ADMIN_TOKEN_SCOPE) {
    return res.status(403).json({
      success: false,
      error: "Administrator privileges are required to access this resource.",
    });
  }
  next();
}

const authenticateAdmin = [authenticateAdminToken, requireAdminRole];

module.exports = {
  authenticate,
  authenticateAdminToken,
  requireAdminRole,
  authenticateAdmin,
  JWT_SECRET: getJwtSecret(),
};
