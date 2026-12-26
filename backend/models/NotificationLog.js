import mongoose from "mongoose";
import { registerModel } from "./model.js";

const notificationLogSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  provider: { type: String, required: true, enum: ["WHATSAPP"] },
  event: { type: String, required: true, enum: ["ORDER_CREATED"] },
  status: { type: String, required: true, enum: ["PENDING", "PROCESSING", "CONFIGURATION_REQUIRED", "SKIPPED_NO_CONSENT", "SENT", "RETRY", "FAILED"], default: "PENDING", index: true },
  attempts: { type: Number, default: 0, min: 0 },
  nextAttemptAt: { type: Date },
  providerMessageId: { type: String, default: "" },
  lastErrorCode: { type: String, default: "" },
  deliveredAt: { type: Date },
}, { timestamps: true });

notificationLogSchema.index({ order: 1, provider: 1, event: 1 }, { unique: true });
notificationLogSchema.index({ status: 1, nextAttemptAt: 1 });

export const NotificationLog = registerModel("NotificationLog", notificationLogSchema);
