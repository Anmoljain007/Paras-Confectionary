import mongoose from "mongoose";
import { registerModel } from "./model.js";

const productVariantSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  label: { type: String, required: true, trim: true, maxlength: 60 },
  sku: { type: String, trim: true, uppercase: true },
  price: { type: Number, required: true, min: 1, max: 100000, validate: Number.isInteger },
  isDefault: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productVariantSchema.index({ product: 1, label: 1 }, { unique: true });
productVariantSchema.index({ sku: 1 }, { unique: true, sparse: true });

export const ProductVariant = registerModel("ProductVariant", productVariantSchema);
