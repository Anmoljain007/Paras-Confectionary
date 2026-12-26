import mongoose from "mongoose";
import { registerModel } from "./model.js";

const orderItemSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  variant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant", required: true },
  productId: { type: mongoose.Schema.Types.Mixed, required: true },
  sku: { type: String, default: "" },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, required: true, trim: true, maxlength: 40 },
  image: { type: String, required: true, maxlength: 2048 },
  variantLabel: { type: String, required: true, trim: true, maxlength: 60 },
  unitPrice: { type: Number, required: true, min: 1 },
  quantity: { type: Number, required: true, min: 1, max: 99, validate: Number.isInteger },
  lineTotal: { type: Number, required: true, min: 1 },
}, { timestamps: true, versionKey: false });

export const OrderItem = registerModel("OrderItem", orderItemSchema);
