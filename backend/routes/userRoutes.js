import { Router } from "express";
import {
  createAddress,
  deleteAddress,
  listAddresses,
  listUsers,
  updateAddress,
  updateProfile,
  updateUserStatus,
} from "../controllers/userController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { addressSchema, addressUpdateSchema, profileSchema, userActiveSchema } from "../validators/userValidators.js";

const router = Router();
router.get("/users", requireAuth, requireRole("admin"), listUsers);
router.patch("/users/:id/status", requireAuth, requireRole("admin"), validate(userActiveSchema), updateUserStatus);
router.patch("/auth/profile", requireAuth, validate(profileSchema), updateProfile);
router.get("/auth/addresses", requireAuth, listAddresses);
router.post("/auth/addresses", requireAuth, validate(addressSchema), createAddress);
router.patch("/auth/addresses/:id", requireAuth, validate(addressUpdateSchema), updateAddress);
router.delete("/auth/addresses/:id", requireAuth, deleteAddress);

export default router;
