import { Router } from "express";
import {
  addCategory,
  addProduct,
  archiveCategory,
  adjustProductStock,
  archiveProduct,
  editCategory,
  editProduct,
  getAdminInventory,
  getAdminCategories,
  getAdminProducts,
  getCategories,
  getInventorySummary,
  getProduct,
  getProducts,
  restoreProduct,
} from "../controllers/catalogController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { categorySchema, categoryUpdateSchema } from "../validators/catalogValidators.js";
import { productInputSchema, productUpdateSchema, stockAdjustmentSchema } from "../validators/productValidators.js";

const router = Router();
const admin = [requireAuth, requireRole("admin")];

router.get("/categories", getCategories);
router.get("/admin/categories", ...admin, getAdminCategories);
router.post("/categories", ...admin, validate(categorySchema), addCategory);
router.patch("/categories/:id", ...admin, validate(categoryUpdateSchema), editCategory);
router.delete("/categories/:id", ...admin, archiveCategory);
router.get("/products", getProducts);
router.get("/products/:id", getProduct);
router.get("/admin/products", ...admin, getAdminProducts);
router.post("/products", ...admin, validate(productInputSchema), addProduct);
router.patch("/products/:id", ...admin, validate(productUpdateSchema), editProduct);
router.delete("/products/:id", ...admin, archiveProduct);
router.post("/products/:id/restore", ...admin, restoreProduct);
router.put("/products/:id/stock", ...admin, validate(stockAdjustmentSchema), adjustProductStock);
router.get("/admin/inventory", ...admin, getAdminInventory);
router.get("/admin/inventory/summary", ...admin, getInventorySummary);

export default router;
