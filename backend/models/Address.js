import mongoose from "mongoose";
import { registerModel } from "./model.js";

const addressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  label: { type: String, trim: true, maxlength: 40, default: "Home" },
  recipientName: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, required: true, trim: true, maxlength: 24 },
  address: { type: String, required: true, trim: true, maxlength: 300 },
  landmark: { type: String, trim: true, maxlength: 120, default: "" },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  state: { type: String, required: true, trim: true, maxlength: 80 },
  pincode: { type: String, required: true, match: /^\d{6}$/ },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

addressSchema.index({ user: 1, isDefault: 1 });

export const Address = registerModel("Address", addressSchema);
