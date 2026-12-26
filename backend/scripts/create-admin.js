import bcrypt from "bcryptjs";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { getConfig } from "../config/env.js";
import { Role, User } from "../models/index.js";

async function main() {
  const config = getConfig();
  if (!config.ADMIN_INITIAL_PASSWORD) {
    throw new Error("Set ADMIN_INITIAL_PASSWORD in backend/.env before creating the initial administrator.");
  }
  await connectDatabase(config.MONGODB_URI);
  const existing = await User.findOne({ adminId: config.ADMIN_ID });
  if (existing) throw new Error(`An administrator with ID ${config.ADMIN_ID} already exists; refusing to replace credentials.`);
  const role = await Role.findOne({ slug: "admin" });
  if (!role) throw new Error("Run npm run seed:catalog before creating the administrator role.");
  await User.create({
    name: "Paras Administrator",
    ...(config.ADMIN_EMAIL ? { email: config.ADMIN_EMAIL.toLowerCase() } : {}),
    adminId: config.ADMIN_ID,
    passwordHash: await bcrypt.hash(config.ADMIN_INITIAL_PASSWORD, 12),
    role: role._id,
    isActive: true,
  });
  console.log(`Administrator ${config.ADMIN_ID} created. Remove ADMIN_INITIAL_PASSWORD from the environment now.`);
}

main()
  .catch((error) => {
    console.error("Administrator creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
