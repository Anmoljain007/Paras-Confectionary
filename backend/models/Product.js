import mongoose from "mongoose";
import { registerModel } from "./model.js";

const productSchema = new mongoose.Schema({
  legacyId: { type: Number, min: 1, sparse: true, unique: true },
  sku: { type: String, trim: true, uppercase: true },
  slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true, index: true },
  badge: { type: String, default: "FRESHLY MADE", maxlength: 40 },
  description: { type: String, required: true, trim: true, maxlength: 240 },
  ingredients: { type: String, default: "Please contact the store for confirmed ingredient details.", maxlength: 2000 },
  allergens: { type: String, default: "Please contact the store before ordering if you have a food allergy.", maxlength: 1000 },
  image: { type: String, required: true, maxlength: 2048 },
  images: { type: [String], default: [] },
  variants: [{ type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" }],
  defaultVariant: { type: mongoose.Schema.Types.ObjectId, ref: "ProductVariant" },
  nutrition: { type: mongoose.Schema.Types.ObjectId, ref: "Nutrition" },
  note: { type: String, default: "", maxlength: 500 },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

productSchema.index({ sku: 1 }, { unique: true, sparse: true });
productSchema.index({ category: 1, isActive: 1, name: 1 });

export const Product = registerModel("Product", productSchema);
