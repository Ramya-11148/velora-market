const express = require("express");
const ctrl = require("../controllers/foodController");
const { authenticateAdmin } = require("../middleware/auth");
const { makeUploader } = require("../middleware/upload");

const router = express.Router();
const foodUpload = makeUploader("food_items");

// Food Categories
router.get("/categories", ctrl.listFoodCategories);
router.post("/categories", authenticateAdmin, ctrl.createFoodCategory);
router.delete("/categories/:id", authenticateAdmin, ctrl.deleteFoodCategory);

// Food Items
router.get("/", ctrl.listFoodItems);
router.get("/:id", ctrl.getFoodItem);
router.post("/", authenticateAdmin, foodUpload.single("image"), ctrl.createFoodItem);
router.put("/:id", authenticateAdmin, foodUpload.single("image"), ctrl.updateFoodItem);
router.patch("/:id", authenticateAdmin, foodUpload.single("image"), ctrl.updateFoodItem);
router.delete("/:id", authenticateAdmin, ctrl.deleteFoodItem);

module.exports = router;
