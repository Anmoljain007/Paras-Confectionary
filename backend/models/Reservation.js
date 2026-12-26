import mongoose from "mongoose";
import { registerModel } from "./model.js";

const reservationSchema = new mongoose.Schema({
  table: { type: mongoose.Schema.Types.ObjectId, ref: "Table", required: true, index: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  guestSessionId: { type: String, index: true },
  customer: {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
  },
  guests: { type: Number, required: true, min: 1, max: 8 },
  visitDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  visitTime: { type: String, required: true, match: /^\d{2}:\d{2} (AM|PM)$/ },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  status: { type: String, required: true, enum: ["CONFIRMED", "CANCELLED", "COMPLETED"], default: "CONFIRMED", index: true },
}, { timestamps: true });

reservationSchema.index({ table: 1, startsAt: 1, status: 1 });
reservationSchema.index({ user: 1, startsAt: -1 });

export const Reservation = registerModel("Reservation", reservationSchema);
