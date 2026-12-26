import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { getConfig } from "../config/env.js";
import { Category, Product } from "../models/index.js";
import { createProduct } from "../services/catalogAdminService.js";
import { categorySchema } from "../validators/catalogValidators.js";
import { productInputSchema } from "../validators/productValidators.js";
import { slugify } from "../utils/slugify.js";

const PRODUCT_KEYS = ["paras-products-v4", "paras-products-v3", "paras-products-v2"];
const CATEGORY_KEYS = ["paras-categories-v3", "paras-categories-v2"];

export async function readReviewedExport(filePath) {
  const contents = await readFile(filePath, "utf8");
  const value = JSON.parse(contents);
  if (value.format !== "paras-local-store-export" || value.version !== 1 || !value.records || typeof value.records !== "object") {
    throw new Error("Unsupported local-store export format.");
  }
  if (value.review?.approved !== true) {
    throw new Error("Review the export and set review.approved to true before importing.");
  }
  return value;
}

function firstRecord(records, keys) {
  for (const key of keys) {
    const value = records[key]?.value;
    if (Array.isArray(value)) return value;
  }
  return [];
}

function normalizeNutrition(value, servingSize) {
  if (!value || typeof value !== "object") return undefined;
  const nutrition = {
    servingSize: String(value.servingSize || servingSize || "1 serving"),
    energyKcal: Number(value.energyKcal),
    proteinG: Number(value.proteinG),
    carbohydratesG: Number(value.carbohydratesG),
    totalSugarsG: Number(value.totalSugarsG),
    addedSugarsG: Number(value.addedSugarsG),
    totalFatG: Number(value.totalFatG),
    saturatedFatG: Number(value.saturatedFatG),
    transFatG: Number(value.transFatG),
    dietaryFibreG: Number(value.dietaryFibreG),
    sodiumMg: Number(value.sodiumMg),
    estimated: true,
    disclaimer: String(value.disclaimer || "Legacy nutrition values are unverified estimates; confirm before publication."),
  };
  return Object.values(nutrition).every((item) => typeof item !== "number" || Number.isFinite(item)) ? nutrition : undefined;
}

function normalizeProduct(product, categoryId, importIndex) {
  const variants = Array.isArray(product.sizes) && product.sizes.length
    ? product.sizes.map((item, index) => ({
      label: String(item.label || product.weight || "1 piece"),
      price: Math.round(Number(item.price || product.price)),
      isDefault: index === 0,
    }))
    : [{ label: String(product.weight || "1 piece"), price: Math.round(Number(product.price)), isDefault: true }];
  const images = Array.isArray(product.images) ? product.images.filter((image) => typeof image === "string") : [];
  const nutrition = normalizeNutrition(product.nutrition, product.weight);
  const input = {
    name: String(product.name || "").trim(),
    slug: `${slugify(String(product.name || "product"))}-local-${importIndex}`,
    categoryId: String(categoryId),
    badge: String(product.badge || "FRESHLY MADE"),
    description: String(product.description || product.name || "Imported legacy product; description requires review."),
    ingredients: String(product.ingredients || "Please contact the store for confirmed ingredient details."),
    allergens: String(product.allergens || "Please contact the store before ordering if you have a food allergy."),
    image: String(product.image || images[0] || "/dessert-placeholder.svg"),
    images: images.length ? images : [],
    note: String(product.note || ""),
    isActive: false,
    stock: 0,
    variants,
    ...(nutrition ? { nutrition } : {}),
  };
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) throw new Error(`Product "${input.name || "(unnamed)"}" needs manual cleanup: ${parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")}.`);
  return parsed.data;
}

async function importReviewedRecords(exportData, apply) {
  const categories = firstRecord(exportData.records, CATEGORY_KEYS);
  const products = firstRecord(exportData.records, PRODUCT_KEYS);
  const categoryMap = new Map();
  let categoriesInserted = 0;
  let productsInserted = 0;
  let conflicts = 0;

  for (const item of categories) {
    const name = String(item?.name || "").trim();
    if (name.length < 2) continue;
    const existing = await Category.findOne({ name }).collation({ locale: "en", strength: 2 });
    if (existing) {
      categoryMap.set(name.toLowerCase(), existing);
      continue;
    }
    const category = categorySchema.safeParse({
      name,
      label: String(item.label || "Imported collection"),
      icon: String(item.icon || "✦"),
      image: String(item.image || "/dessert-placeholder.svg"),
      sortOrder: Number.isInteger(item.sortOrder) ? item.sortOrder : 0,
      isActive: true,
    });
    if (!category.success) {
      conflicts += 1;
      console.warn(`Skipped local category "${name}": ${category.error.issues.map((issue) => issue.path.join(".")).join(", ")}.`);
      continue;
    }
    const slug = slugify(name);
    const slugConflict = await Category.findOne({ slug });
    if (slugConflict) {
      conflicts += 1;
      console.warn(`Skipped local category "${name}": its generated slug is already used.`);
      continue;
    }
    const record = { ...category.data, slug };
    categoryMap.set(name.toLowerCase(), apply ? await Category.create(record) : { ...record, _id: new mongoose.Types.ObjectId() });
    categoriesInserted += 1;
  }

  const databaseCategories = await Category.find().lean();
  for (const category of databaseCategories) categoryMap.set(category.name.toLowerCase(), category);

  for (const [index, item] of products.entries()) {
    const name = String(item?.name || "").trim();
    const categoryName = String(item?.category || "").trim();
    const category = categoryMap.get(categoryName.toLowerCase());
    if (!name || !category) {
      conflicts += 1;
      console.warn(`Skipped local product ${index + 1}: name or category is missing.`);
      continue;
    }
    const duplicate = await Product.findOne({ name }).collation({ locale: "en", strength: 2 });
    if (duplicate) {
      conflicts += 1;
      console.warn(`Skipped "${name}": a product with that name already exists; existing data was not changed.`);
      continue;
    }
    try {
      const input = normalizeProduct(item, category._id, index + 1);
      if (apply) await createProduct(input, undefined);
      productsInserted += 1;
    } catch (error) {
      conflicts += 1;
      console.warn(`Skipped "${name}": ${error.message}`);
    }
  }

  return { categoriesInserted, productsInserted, conflicts };
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) throw new Error("Usage: npm run import:local-store -- <reviewed-export.json> [--apply]");
  const apply = process.argv.includes("--apply");
  const exportData = await readReviewedExport(resolve(filePath));
  const config = getConfig();
  await connectDatabase(config.MONGODB_URI);
  const result = await importReviewedRecords(exportData, apply);
  const historical = ["paras-orders-v1", "paras-inventory-v1", "paras-availability-v1"]
    .filter((key) => exportData.records[key]?.value !== undefined);
  console.log(`${apply ? "Import complete" : "Dry run complete"}: ${result.categoriesInserted} category insert(s), ${result.productsInserted} product insert(s), ${result.conflicts} conflict(s).`);
  console.log("Imported products are inactive with zero stock. Review and activate them in Admin only after verification.");
  if (historical.length) console.log(`Historical ${historical.join(", ")} records remain in the export and were not imported. Reconcile them manually; existing records were not overwritten.`);
  if (!apply) console.log("No database records were changed. Add --apply to insert the reviewed categories and products.");
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main()
    .catch((error) => {
      console.error(`Local-store import failed: ${error.message}`);
      process.exitCode = 1;
    })
    .finally(disconnectDatabase);
}
