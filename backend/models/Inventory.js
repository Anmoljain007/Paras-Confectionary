import mongoose from "mongoose";
import { registerModel } from "./model.js";

const inventorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, unique: true },
  quantity: { type: Number, required: true, min: 0, max: 999, validate: Number.isInteger },
  lowStockThreshold: { type: Number, default: 3, min: 0, max: 999 },
}, { timestamps: true });

export const Inventory = registerModel("Inventory", inventorySchema);
