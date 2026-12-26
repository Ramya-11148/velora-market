const express = require("express");
const ctrl = require("../controllers/productController");
const { authenticateAdmin } = require("../middleware/auth");
const { makeUploader } = require("../middleware/upload");

const router = express.Router();
const productUpload = makeUploader("products");
const catUpload = makeUploader("product_categories");

// Categories
router.get("/categories", ctrl.listCategories);
router.post("/categories", authenticateAdmin, catUpload.single("image"), ctrl.createCategory);
router.delete("/categories/:id", authenticateAdmin, ctrl.deleteCategory);

// Products
router.get("/", ctrl.listProducts);
router.get("/:id", ctrl.getProduct);
router.post("/", authenticateAdmin, productUpload.single("image"), ctrl.createProduct);
router.put("/:id", authenticateAdmin, productUpload.single("image"), ctrl.updateProduct);
router.patch("/:id", authenticateAdmin, productUpload.single("image"), ctrl.updateProduct);
router.delete("/:id", authenticateAdmin, ctrl.deleteProduct);

module.exports = router;
