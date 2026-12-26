import mongoose from "mongoose";
import { registerModel } from "./model.js";

const inventoryTransactionSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  kind: { type: String, required: true, enum: ["INITIAL", "ORDER_RESERVED", "ORDER_CANCELLED", "ADMIN_ADJUSTMENT"] },
  delta: { type: Number, required: true, validate: Number.isInteger },
  before: { type: Number, required: true, min: 0 },
  after: { type: Number, required: true, min: 0 },
  note: { type: String, default: "", maxlength: 200 },
}, { timestamps: true });

inventoryTransactionSchema.index({ product: 1, createdAt: -1 });

export const InventoryTransaction = registerModel("InventoryTransaction", inventoryTransactionSchema);
