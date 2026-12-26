import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { getConfig } from "../config/env.js";
import "../models/index.js";

async function main() {
  const config = getConfig();
  await connectDatabase(config.MONGODB_URI);
  const models = Object.values(mongoose.models);
  for (const model of models) await model.createIndexes();
  console.log(`Created or verified indexes for ${models.length} MongoDB models.`);
}

main()
  .catch((error) => {
    console.error("MongoDB index synchronization failed:", error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
