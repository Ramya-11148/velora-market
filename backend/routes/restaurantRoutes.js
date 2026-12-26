const express = require("express");
const ctrl = require("../controllers/restaurantController");
const { authenticateAdmin } = require("../middleware/auth");
const { makeUploader } = require("../middleware/upload");

const router = express.Router();
const restUpload = makeUploader("restaurants");

router.get("/", ctrl.listRestaurants);
router.get("/:id", ctrl.getRestaurantWithMenu);
router.get("/:id/menu", ctrl.getRestaurantWithMenu);
router.post("/", authenticateAdmin, restUpload.single("image"), ctrl.createRestaurant);
router.put("/:id", authenticateAdmin, restUpload.single("image"), ctrl.updateRestaurant);
router.patch("/:id", authenticateAdmin, restUpload.single("image"), ctrl.updateRestaurant);
router.delete("/:id", authenticateAdmin, ctrl.deleteRestaurant);

module.exports = router;
