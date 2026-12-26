import { Router } from "express";
import { receiveRazorpayWebhook } from "../controllers/webhookController.js";

const router = Router();
router.post("/razorpay", receiveRazorpayWebhook);

export default router;
