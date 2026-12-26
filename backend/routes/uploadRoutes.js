import { Router } from "express";
import { parseImageUpload, requireUploadConfiguration, uploadProductImageController } from "../controllers/uploadController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.post(
  "/products",
  requireAuth,
  requireRole("admin"),
  requireUploadConfiguration,
  parseImageUpload,
  uploadProductImageController,
);
export default router;
