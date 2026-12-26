import { Router } from "express";
import {
  currentUser,
  getCsrfToken,
  refresh,
  register,
  signIn,
  signOut,
  signOutAll,
  updatePassword,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/limits.js";
import { validate } from "../middleware/validate.js";
import { changePasswordSchema, loginSchema, registerSchema } from "../validators/authValidators.js";

const router = Router();
router.get("/csrf", getCsrfToken);
router.get("/me", requireAuth, currentUser);
router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), signIn);
router.post("/refresh", refresh);
router.post("/logout", signOut);
router.post("/logout-all", requireAuth, signOutAll);
router.post("/password", requireAuth, validate(changePasswordSchema), updatePassword);

export default router;
