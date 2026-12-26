const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const ADMIN_TOKEN_SCOPE = "velora_admin";

function getJwtSecret() {
  return (
    process.env.JWT_SECRET ||
    "velora-fallback-dev-secret-please-set-JWT_SECRET-in-backend-env"
  );
}

// Hash the configured admin password once at startup so plain text is never stored in memory or DB
let cachedState = {
  sourceKey: null,
  email: "",
  passwordHash: "",
};

function getAdminAuthConfig() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const providedHash = String(process.env.ADMIN_PASSWORD_HASH || "").trim();
  const rawPassword = String(process.env.ADMIN_PASSWORD || "");

  const configured = Boolean(email && (providedHash || rawPassword));
  if (!configured) {
    return { configured: false, email: "", passwordHash: "" };
  }

  const key = `${email}|${providedHash || rawPassword}`;
  if (cachedState.sourceKey !== key) {
    const passwordHash = providedHash || bcrypt.hashSync(rawPassword, 10);
    cachedState = {
      sourceKey: key,
      email,
      passwordHash,
    };
  }

  return {
    configured: true,
    email: cachedState.email,
    passwordHash: cachedState.passwordHash,
  };
}

async function verifyAdminCredentials(emailInput, passwordInput) {
  const cfg = getAdminAuthConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      status: 503,
      error:
        "Admin authentication is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH) in backend/.env.",
    };
  }

  const submittedEmail = String(emailInput || "").trim().toLowerCase();
  const submittedPassword = String(passwordInput || "");

  if (!submittedEmail || !submittedPassword) {
    return {
      ok: false,
      status: 400,
      error: "Administrator email and password are required.",
    };
  }

  // Always run bcrypt comparison so timing stays consistent
  const passwordMatches = await bcrypt.compare(submittedPassword, cfg.passwordHash);
  const emailMatches =
    submittedEmail.length === cfg.email.length &&
    crypto.timingSafeEqual(Buffer.from(submittedEmail), Buffer.from(cfg.email));

  if (!emailMatches || !passwordMatches) {
    return {
      ok: false,
      status: 401,
      error: "Invalid administrator email or password.",
    };
  }

  const adminUser = {
    id: "admin",
    email: cfg.email,
    full_name: process.env.ADMIN_NAME || "Store Administrator",
    role: "admin",
    is_admin: true,
  };

  return { ok: true, admin: adminUser };
}

function issueAdminToken(adminUser) {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: "admin",
      email: adminUser.email,
      full_name: adminUser.full_name,
      role: "admin",
      scope: ADMIN_TOKEN_SCOPE,
      jti,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_ADMIN_EXPIRES_IN || "12h" }
  );
  return { token, jti };
}

module.exports = {
  ADMIN_TOKEN_SCOPE,
  getJwtSecret,
  getAdminAuthConfig,
  verifyAdminCredentials,
  issueAdminToken,
};
