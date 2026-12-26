import { Router } from "express";
import authRoutes from "./authRoutes.js";
import catalogRoutes from "./catalogRoutes.js";
import healthRoutes from "./healthRoutes.js";
import orderRoutes from "./orderRoutes.js";
import reservationRoutes from "./reservationRoutes.js";
import userRoutes from "./userRoutes.js";
import uploadRoutes from "./uploadRoutes.js";
import webhookRoutes from "./webhookRoutes.js";

const router = Router();
router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/", catalogRoutes);
router.use("/orders", orderRoutes);
router.use("/reservations", reservationRoutes);
router.use("/", userRoutes);
router.use("/uploads", uploadRoutes);
router.use("/webhooks", webhookRoutes);

export default router;
