import mongoose from "mongoose";
import { registerModel } from "./model.js";

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  guestSessionId: { type: String, index: true },
  orderType: { type: String, required: true, enum: ["DELIVERY", "DINE_IN"] },
  status: { type: String, required: true, enum: ["RECEIVED", "CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"], default: "RECEIVED", index: true },
  customer: {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
    whatsappOptIn: { type: Boolean, default: false },
  },
  deliveryAddress: {
    address: { type: String, trim: true, maxlength: 300 },
    landmark: { type: String, trim: true, maxlength: 120, default: "" },
    city: { type: String, trim: true, maxlength: 80 },
    state: { type: String, trim: true, maxlength: 80 },
    pincode: { type: String, match: /^\d{6}$/ },
  },
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: "Reservation" },
  dineIn: {
    table: { type: mongoose.Schema.Types.ObjectId, ref: "Table" },
    tableNumber: { type: String, trim: true, maxlength: 30 },
    guests: { type: Number, min: 1, max: 8 },
    visitDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    visitTime: { type: String, match: /^\d{2}:\d{2} (AM|PM)$/ },
  },
  items: [{ type: mongoose.Schema.Types.ObjectId, ref: "OrderItem", required: true }],
  subtotal: { type: Number, required: true, min: 0 },
  delivery: { type: Number, required: true, min: 0, default: 0 },
  total: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, required: true, enum: ["COD", "AT_CAFE", "RAZORPAY"] },
  paymentStatus: { type: String, required: true, enum: ["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED"], default: "PENDING" },
  stockRestored: { type: Boolean, default: false },
  history: [{
    status: { type: String, required: true },
    time: { type: Date, required: true },
    note: { type: String, default: "", maxlength: 200 },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  }],
  idempotencyKey: { type: String, required: true },
}, { timestamps: true });

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ guestSessionId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ idempotencyKey: 1 }, { unique: true });

export const Order = registerModel("Order", orderSchema);
