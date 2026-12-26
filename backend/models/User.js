import mongoose from "mongoose";
import { registerModel } from "./model.js";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 24 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: mongoose.Schema.Types.ObjectId, ref: "Role", required: true, index: true },
  adminId: { type: String, uppercase: true, trim: true },
  isActive: { type: Boolean, default: true, index: true },
  passwordChangedAt: { type: Date },
}, { timestamps: true });

userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
userSchema.index({ adminId: 1 }, { unique: true, partialFilterExpression: { adminId: { $type: "string" } } });

export const User = registerModel("User", userSchema);
