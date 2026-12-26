const express = require("express");
const ctrl = require("../controllers/cartController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

router.get("/", ctrl.getCart);
router.post("/add", ctrl.addToCart);
router.put("/update", ctrl.updateCartItem);
router.put("/update/:id", ctrl.updateCartItem);
router.delete("/remove/:id", ctrl.removeCartItem);
router.delete("/clear", ctrl.clearCart);

module.exports = router;
