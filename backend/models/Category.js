import mongoose from "mongoose";
import { registerModel } from "./model.js";

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  slug: { type: String, required: true, lowercase: true, unique: true, trim: true },
  label: { type: String, default: "A Paras collection", maxlength: 80 },
  icon: { type: String, default: "✦", maxlength: 8 },
  image: { type: String, default: "/dessert-placeholder.svg", maxlength: 2048 },
  sortOrder: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

categorySchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

export const Category = registerModel("Category", categorySchema);
