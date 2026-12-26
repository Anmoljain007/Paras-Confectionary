import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { getConfig } from "../config/env.js";
import { Role, Category, Inventory, InventoryTransaction, Product, ProductVariant, Nutrition, Table } from "../models/index.js";
import { estimateNutrition } from "../../src/data/nutrition.js";
import { buildCategories, categories, products } from "../../src/data/products.js";
import { slugify } from "../utils/slugify.js";

async function seedRoles() {
  for (const role of [
    { slug: "customer", name: "Customer", permissions: [] },
    { slug: "admin", name: "Administrator", permissions: ["catalog:write", "orders:manage", "inventory:manage", "reservations:manage", "users:manage"] },
  ]) {
    await Role.updateOne({ slug: role.slug }, { $setOnInsert: role }, { upsert: true });
  }
}

async function seedCatalogue(config) {
  const categoryRecords = new Map();
  const categoryDetails = buildCategories(products, categories);
  for (const [index, details] of categoryDetails.entries()) {
    const { name } = details;
    const category = await Category.findOneAndUpdate(
      { slug: slugify(name) },
      { $setOnInsert: { ...details, slug: slugify(name), sortOrder: index + 1 } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    categoryRecords.set(name, category);
  }

  for (const [index, item] of products.entries()) {
    const category = categoryRecords.get(item.category);
    if (!category) throw new Error(`No seeded category found for product ${item.name}.`);
    const product = await Product.findOneAndUpdate(
      { legacyId: item.id },
      {
        $setOnInsert: {
          legacyId: item.id,
          sku: `PARAS-${String(item.id).padStart(4, "0")}`,
          slug: `${slugify(item.name)}-${item.id}`,
          name: item.name,
          category: category._id,
          badge: item.badge || "FRESHLY MADE",
          description: item.description,
          ingredients: item.ingredients || "Please contact the store for confirmed ingredient details.",
          allergens: item.allergens || "Please contact the store before ordering if you have a food allergy.",
          image: item.image,
          images: item.images || [item.image],
          note: item.note || "",
          isActive: true,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );

    const variant = await ProductVariant.findOneAndUpdate(
      { product: product._id, label: item.weight || "1 piece" },
      { $setOnInsert: { product: product._id, label: item.weight || "1 piece", price: item.price, isDefault: true, isActive: true } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    const nutritionData = item.nutrition || estimateNutrition(item.name, item.category, item.weight);
    const nutrition = await Nutrition.findOneAndUpdate(
      { product: product._id },
      { $setOnInsert: { ...nutritionData, product: product._id, estimated: true } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    await Product.updateOne({ _id: product._id }, { $addToSet: { variants: variant._id } });
    await Product.updateOne(
      { _id: product._id, $or: [{ defaultVariant: { $exists: false } }, { defaultVariant: null }] },
      { $set: { defaultVariant: variant._id } },
    );
    await Product.updateOne(
      { _id: product._id, $or: [{ nutrition: { $exists: false } }, { nutrition: null }] },
      { $set: { nutrition: nutrition._id } },
    );

    const stock = await Inventory.updateOne(
      { product: product._id },
      { $setOnInsert: { product: product._id, quantity: config.DEFAULT_PRODUCT_STOCK, lowStockThreshold: 3 } },
      { upsert: true },
    );
    if (stock.upsertedCount) {
      await InventoryTransaction.create({
        product: product._id,
        kind: "INITIAL",
        delta: config.DEFAULT_PRODUCT_STOCK,
        before: 0,
        after: config.DEFAULT_PRODUCT_STOCK,
        note: "Development seed default; verify physical stock before accepting orders.",
      });
    }
    if ((index + 1) % 20 === 0) console.log(`Seeded ${index + 1}/${products.length} catalogue records.`);
  }
}

async function seedTables() {
  for (let index = 1; index <= 12; index += 1) {
    const number = `Table ${String(index).padStart(2, "0")}`;
    await Table.updateOne(
      { number },
      { $setOnInsert: { number, capacity: index <= 4 ? 2 : 4, isActive: true } },
      { upsert: true },
    );
  }
}

async function main() {
  const config = getConfig();
  await connectDatabase(config.MONGODB_URI);
  await seedRoles();
  await seedCatalogue(config);
  await seedTables();
  console.log(`Catalogue seed complete: ${products.length} products, ${categories.length} categories, 12 tables.`);
}

main()
  .catch((error) => {
    console.error("Catalogue seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
