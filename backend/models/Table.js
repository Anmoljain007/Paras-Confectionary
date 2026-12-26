import mongoose from "mongoose";
import { registerModel } from "./model.js";

const tableSchema = new mongoose.Schema({
  number: { type: String, required: true, trim: true, maxlength: 30, unique: true },
  capacity: { type: Number, required: true, min: 1, max: 20, default: 4 },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

export const Table = registerModel("Table", tableSchema);
