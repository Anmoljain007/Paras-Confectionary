import mongoose from "mongoose";
import { registerModel } from "./model.js";

const roleSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, enum: ["customer", "admin"] },
  name: { type: String, required: true, trim: true },
  permissions: { type: [String], default: [] },
}, { timestamps: true });

export const Role = registerModel("Role", roleSchema);
