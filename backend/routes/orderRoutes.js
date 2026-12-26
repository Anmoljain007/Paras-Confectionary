import { Router } from "express";
import {
  cancelOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getSingleOrder,
  startOrderPayment,
  updateOrderStatus,
  verifyOrderPayment,
} from "../controllers/orderController.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createOrderSchema, orderStatusSchema } from "../validators/orderValidators.js";

const router = Router();
const admin = [requireAuth, requireRole("admin")];

router.post("/", optionalAuth, validate(createOrderSchema), createOrder);
router.get("/mine", optionalAuth, getMyOrders);
router.get("/", ...admin, getAllOrders);
router.get("/:id", optionalAuth, getSingleOrder);
router.post("/:id/cancel", optionalAuth, cancelOrder);
router.post("/:id/payment", optionalAuth, startOrderPayment);
router.post("/:id/payment/verify", optionalAuth, verifyOrderPayment);
router.patch("/:id/status", ...admin, validate(orderStatusSchema), updateOrderStatus);

export default router;
