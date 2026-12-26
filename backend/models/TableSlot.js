import mongoose from "mongoose";
import { registerModel } from "./model.js";

const tableSlotSchema = new mongoose.Schema({
  table: { type: mongoose.Schema.Types.ObjectId, ref: "Table", required: true },
  slotKey: { type: String, required: true },
  reservation: { type: mongoose.Schema.Types.ObjectId, ref: "Reservation", required: true },
}, { timestamps: true });

tableSlotSchema.index({ table: 1, slotKey: 1 }, { unique: true });
tableSlotSchema.index({ reservation: 1 });

export const TableSlot = registerModel("TableSlot", tableSlotSchema);
