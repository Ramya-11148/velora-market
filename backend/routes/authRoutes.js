const express = require("express");
const ctrl = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const { makeUploader } = require("../middleware/upload");

const router = express.Router();
const avatarUpload = makeUploader("avatars");

router.post("/register", ctrl.register);
router.post("/login", ctrl.login);
router.post("/logout", authenticate, ctrl.logout);
router.get("/profile", authenticate, ctrl.getProfile);
router.put("/profile", authenticate, avatarUpload.single("avatar"), ctrl.updateProfile);
router.patch("/profile", authenticate, avatarUpload.single("avatar"), ctrl.updateProfile);
router.post("/forgot-password", ctrl.forgotPassword);
router.post("/reset-password", ctrl.resetPassword);
router.post("/change-password", authenticate, ctrl.changePassword);
router.get("/addresses", authenticate, ctrl.listAddresses);
router.post("/addresses", authenticate, ctrl.createAddress);
router.delete("/addresses/:id", authenticate, ctrl.deleteAddress);

module.exports = router;
