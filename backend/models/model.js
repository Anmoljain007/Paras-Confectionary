import mongoose from "mongoose";

export function registerModel(name, schema) {
  return mongoose.models[name] || mongoose.model(name, schema);
}
