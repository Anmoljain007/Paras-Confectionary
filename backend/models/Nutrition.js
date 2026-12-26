import mongoose from "mongoose";
import { registerModel } from "./model.js";

const nutritionSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, unique: true },
  servingSize: { type: String, required: true, trim: true, maxlength: 80 },
  energyKcal: { type: Number, required: true, min: 0 },
  proteinG: { type: Number, required: true, min: 0 },
  carbohydratesG: { type: Number, required: true, min: 0 },
  totalSugarsG: { type: Number, required: true, min: 0 },
  addedSugarsG: { type: Number, required: true, min: 0 },
  totalFatG: { type: Number, required: true, min: 0 },
  saturatedFatG: { type: Number, required: true, min: 0 },
  transFatG: { type: Number, required: true, min: 0 },
  dietaryFibreG: { type: Number, required: true, min: 0 },
  sodiumMg: { type: Number, required: true, min: 0 },
  estimated: { type: Boolean, default: true, required: true },
  disclaimer: { type: String, required: true, maxlength: 800 },
  verifiedAt: { type: Date },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

export const Nutrition = registerModel("Nutrition", nutritionSchema);
