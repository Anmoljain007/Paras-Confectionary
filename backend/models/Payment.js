import mongoose from "mongoose";
import { registerModel } from "./model.js";

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  method: { type: String, required: true, enum: ["COD", "AT_CAFE", "RAZORPAY"] },
  status: { type: String, required: true, enum: ["PENDING", "CREATING", "CREATED", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"], default: "PENDING" },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: "INR", enum: ["INR"] },
  providerOrderId: { type: String, sparse: true, unique: true },
  providerPaymentId: { type: String, sparse: true, unique: true },
  failureCode: { type: String, default: "" },
  verifiedAt: { type: Date },
}, { timestamps: true });

paymentSchema.index({ order: 1, createdAt: -1 });

export const Payment = registerModel("Payment", paymentSchema);
