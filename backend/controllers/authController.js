const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { readDb, mutateDb, nextId, nowIso } = require("../data/db");
const { getJwtSecret } = require("../services/adminAuthService");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const { fileUrlFromMulter } = require("../middleware/upload");
const { formatUser } = require("../models/serializers");

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, scope: "customer", jti: crypto.randomUUID() },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

const register = asyncHandler(async (req, res) => {
  const fullName = String(req.body.full_name || req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = String(req.body.phone_number || req.body.phone || "").trim();
  const address = String(req.body.address || "").trim();
  const password = String(req.body.password || "");
  const confirm = req.body.confirm_password !== undefined ? String(req.body.confirm_password) : password;

  if (fullName.length < 2) throw new AppError("Full name is required.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError("Please enter a valid email address.", 400);
  if (phone.replace(/\D/g, "").length < 7) throw new AppError("Please enter a valid phone number.", 400);
  if (!address) throw new AppError("Delivery address is required.", 400);
  if (password.length < 6) throw new AppError("Password must be at least 6 characters.", 400);
  if (password !== confirm) throw new AppError("Passwords do not match.", 400);

  const hash = await bcrypt.hash(password, 10);

  const newUser = await mutateDb((db) => {
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new AppError("An account with this email already exists.", 400);
    }
    const ts = nowIso();
    const user = {
      id: nextId(db, "users"),
      full_name: fullName,
      email,
      phone_number: phone,
      password_hash: hash,
      role: "customer",
      is_active: true,
      address,
      bio: "",
      avatar_url: null,
      last_login: ts,
      created_at: ts,
      updated_at: ts,
    };
    db.users.push(user);
    db.addresses.push({
      id: nextId(db, "addresses"),
      user_id: user.id,
      label: "Home",
      recipient_name: fullName,
      phone_number: phone,
      street_address: address,
      city: "",
      state: "",
      postal_code: "",
      country: "India",
      is_default: true,
      created_at: ts,
      updated_at: ts,
    });
    return user;
  });

  res.status(201).json({
    success: true,
    message: "Account created successfully.",
    token: signToken(newUser),
    user: formatUser(newUser),
  });
});

const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const requireAdmin = Boolean(req.body.require_admin);

  if (requireAdmin) {
    throw new AppError(
      "Administrator login is only available at /admin/login.",
      403
    );
  }

  if (!email || !password) throw new AppError("Email and password are required.", 400);

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) throw new AppError("Invalid email or password.", 401);
  if (user.role === "admin") {
    throw new AppError(
      "Administrator accounts must sign in at /admin/login.",
      403
    );
  }
  if (!user.is_active) throw new AppError("Your account has been deactivated.", 403);

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new AppError("Invalid email or password.", 401);

  await mutateDb((draft) => {
    const target = draft.users.find((u) => u.id === user.id);
    if (target) target.last_login = nowIso();
  });

  res.json({
    success: true,
    message: "Signed in successfully.",
    token: signToken(user),
    user: formatUser(user),
  });
});

const logout = asyncHandler(async (req, res) => {
  const jti = req.tokenPayload?.jti;
  if (jti) {
    await mutateDb((db) => {
      if (!db.revoked_tokens.some((t) => t.jti === jti)) {
        db.revoked_tokens.push({ jti, created_at: nowIso() });
      }
      // Keep list compact
      if (db.revoked_tokens.length > 500) {
        db.revoked_tokens = db.revoked_tokens.slice(-500);
      }
    });
  }
  res.json({ success: true, message: "Logged out successfully." });
});

const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, ...formatUser(req.user) });
});

const updateProfile = asyncHandler(async (req, res) => {
  const updated = await mutateDb((db) => {
    const user = db.users.find((u) => Number(u.id) === Number(req.user.id));
    if (!user) throw new AppError("User not found.", 404);
    if (req.body.full_name !== undefined) user.full_name = String(req.body.full_name).trim();
    if (req.body.phone_number !== undefined) user.phone_number = String(req.body.phone_number).trim();
    if (req.body.address !== undefined) user.address = String(req.body.address).trim();
    if (req.body.bio !== undefined) user.bio = String(req.body.bio).trim();
    if (req.file) user.avatar_url = fileUrlFromMulter(req.file, "avatars");
    user.updated_at = nowIso();
    return user;
  });
  res.json({ success: true, message: "Profile updated successfully.", user: formatUser(updated) });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  let resetToken = null;
  await mutateDb((db) => {
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.is_active);
    if (user) {
      db.password_reset_tokens.forEach((t) => {
        if (t.user_id === user.id && !t.used_at) t.used_at = nowIso();
      });
      resetToken = crypto.randomBytes(20).toString("hex");
      db.password_reset_tokens.push({
        id: nextId(db, "password_reset_tokens"),
        user_id: user.id,
        token: resetToken,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        used_at: null,
        created_at: nowIso(),
      });
    }
  });
  res.json({
    success: true,
    message: "If an account exists with this email, a reset token has been generated.",
    ...(resetToken ? { reset_token: resetToken } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const token = String(req.body.token || "").trim();
  const newPassword = String(req.body.new_password || "");
  const confirm = String(req.body.confirm_password || "");
  if (newPassword.length < 6) throw new AppError("Password must be at least 6 characters.", 400);
  if (newPassword !== confirm) throw new AppError("Passwords do not match.", 400);
  const hash = await bcrypt.hash(newPassword, 10);

  await mutateDb((db) => {
    const rec = db.password_reset_tokens.find(
      (t) => t.token === token && !t.used_at && new Date(t.expires_at).getTime() > Date.now()
    );
    if (!rec) throw new AppError("Invalid or expired password reset token.", 400);
    const user = db.users.find((u) => u.id === rec.user_id);
    if (!user) throw new AppError("User not found.", 404);
    user.password_hash = hash;
    user.updated_at = nowIso();
    rec.used_at = nowIso();
  });

  res.json({ success: true, message: "Password reset successfully. You can now sign in." });
});

const changePassword = asyncHandler(async (req, res) => {
  const currPw = String(req.body.current_password || "");
  const newPw = String(req.body.new_password || "");
  const confirm = String(req.body.confirm_password || "");
  if (newPw.length < 6) throw new AppError("New password must be at least 6 characters.", 400);
  if (newPw !== confirm) throw new AppError("Passwords do not match.", 400);

  const ok = await bcrypt.compare(currPw, req.user.password_hash);
  if (!ok) throw new AppError("Current password is incorrect.", 400);
  const hash = await bcrypt.hash(newPw, 10);

  await mutateDb((db) => {
    const user = db.users.find((u) => u.id === req.user.id);
    if (user) {
      user.password_hash = hash;
      user.updated_at = nowIso();
    }
  });

  res.json({ success: true, message: "Password updated successfully." });
});

const listAddresses = asyncHandler(async (req, res) => {
  const db = readDb();
  const list = db.addresses
    .filter((a) => Number(a.user_id) === Number(req.user.id))
    .sort((a, b) => Number(b.is_default) - Number(a.is_default));
  res.json(list);
});

const createAddress = asyncHandler(async (req, res) => {
  const { label = "Home", recipient_name, phone_number, street_address, city = "", state = "", postal_code = "", country = "India", is_default = false } = req.body;
  if (!recipient_name || !phone_number || !street_address) {
    throw new AppError("Recipient name, phone number, and street address are required.", 400);
  }
  const addr = await mutateDb((db) => {
    const existing = db.addresses.filter((a) => Number(a.user_id) === Number(req.user.id));
    const makeDefault = Boolean(is_default) || existing.length === 0;
    if (makeDefault) existing.forEach((a) => (a.is_default = false));
    const ts = nowIso();
    const row = {
      id: nextId(db, "addresses"),
      user_id: req.user.id,
      label,
      recipient_name: String(recipient_name).trim(),
      phone_number: String(phone_number).trim(),
      street_address: String(street_address).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      postal_code: String(postal_code).trim(),
      country: String(country).trim(),
      is_default: makeDefault,
      created_at: ts,
      updated_at: ts,
    };
    db.addresses.push(row);
    return row;
  });
  res.status(201).json(addr);
});

const deleteAddress = asyncHandler(async (req, res) => {
  await mutateDb((db) => {
    const idx = db.addresses.findIndex(
      (a) => Number(a.id) === Number(req.params.id) && Number(a.user_id) === Number(req.user.id)
    );
    if (idx === -1) throw new AppError("Address not found.", 404);
    db.addresses.splice(idx, 1);
  });
  res.json({ success: true, message: "Address deleted." });
});

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  forgotPassword,
  resetPassword,
  changePassword,
  listAddresses,
  createAddress,
  deleteAddress,
};
