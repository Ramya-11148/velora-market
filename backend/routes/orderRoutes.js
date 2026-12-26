const express = require("express");
const ctrl = require("../controllers/orderController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use(authenticate);

router.post("/", ctrl.placeOrder);
router.get("/", ctrl.listMyOrders);
router.get("/:id", ctrl.getOrderDetail);
router.post("/:id/cancel", ctrl.cancelOrder);

module.exports = router;
