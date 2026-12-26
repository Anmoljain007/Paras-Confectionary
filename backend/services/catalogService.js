import mongoose from "mongoose";
import { Category, Inventory, Nutrition, Product, ProductVariant } from "../models/index.js";
import { formatNutritionSummary } from "../../src/data/nutrition.js";
import { ApiError } from "../utils/apiError.js";

const populatedProduct = [
  { path: "category", select: "name slug label icon image isActive sortOrder" },
  { path: "variants", match: { isActive: true }, options: { sort: { isDefault: -1, price: 1 } } },
  { path: "defaultVariant" },
  { path: "nutrition" },
];

export function productDto(product, inventory = null) {
  const variants = (product.variants || []).filter((item) => item.isActive !== false);
  const defaultVariant = variants.find((item) => String(item._id) === String(product.defaultVariant?._id || product.defaultVariant))
    || variants.find((item) => item.isDefault)
    || variants[0];
  const quantity = Math.max(0, Number(inventory?.quantity ?? 0));
  const nutrition = product.nutrition ? {
    servingSize: product.nutrition.servingSize,
    energyKcal: product.nutrition.energyKcal,
    proteinG: product.nutrition.proteinG,
    carbohydratesG: product.nutrition.carbohydratesG,
    totalSugarsG: product.nutrition.totalSugarsG,
    addedSugarsG: product.nutrition.addedSugarsG,
    totalFatG: product.nutrition.totalFatG,
    saturatedFatG: product.nutrition.saturatedFatG,
    transFatG: product.nutrition.transFatG,
    dietaryFibreG: product.nutrition.dietaryFibreG,
    sodiumMg: product.nutrition.sodiumMg,
    estimate: product.nutrition.estimated,
    disclaimer: product.nutrition.disclaimer,
  } : null;
  return {
    id: product.legacyId ?? String(product._id),
    slug: product.slug,
    sku: product.sku || "",
    name: product.name,
    category: product.category?.name || "",
    categoryId: String(product.category?._id || product.category),
    price: Number(defaultVariant?.price || 0),
    weight: defaultVariant?.label || "",
    badge: product.badge,
    description: product.description,
    image: product.image,
    images: product.images?.length ? product.images : [product.image],
    ingredients: product.ingredients,
    allergens: product.allergens,
    note: product.note,
    sizes: variants.map((item) => ({ id: String(item._id), label: item.label, price: item.price })),
    nutrition,
    calories: nutrition ? formatNutritionSummary(nutrition) : "Nutrition estimate unavailable.",
    isAvailable: product.isActive && quantity > 0,
    isActive: product.isActive,
    stockQuantity: quantity,
    updatedAt: product.updatedAt,
  };
}

export function categoryDto(category, count) {
  return {
    id: String(category._id),
    name: category.name,
    slug: category.slug,
    label: category.label,
    icon: category.icon,
    image: category.image,
    count,
    published: category.isActive && count >= 5 && count <= 10,
    isActive: category.isActive,
  };
}

async function productCounts() {
  const rows = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

export async function listPublicCategories() {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    productCounts(),
  ]);
  return categories.map((item) => categoryDto(item, counts.get(String(item._id)) || 0))
    .filter((item) => item.published);
}

export async function listAdminCategories() {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    productCounts(),
  ]);
  return categories.map((item) => categoryDto(item, counts.get(String(item._id)) || 0));
}

export async function listPublicProducts({ category, search, sort } = {}) {
  const categories = await listPublicCategories();
  const allowedCategoryIds = categories
    .filter((item) => !category || category === item.name || category === item.slug)
    .map((item) => new mongoose.Types.ObjectId(item.id));
  if (!allowedCategoryIds.length) return [];

  const query = { isActive: true, category: { $in: allowedCategoryIds } };
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
    ];
  }
  let cursor = Product.find(query).populate(populatedProduct);
  if (sort === "price-low" || sort === "price-high") {
    const items = await cursor.lean();
    const quantities = await inventoryFor(items);
    return items.map((item) => productDto(item, quantities.get(String(item._id))))
      .sort((a, b) => sort === "price-low" ? a.price - b.price : b.price - a.price);
  }
  if (sort === "name") cursor = cursor.sort({ name: 1 });
  else cursor = cursor.sort({ createdAt: 1, _id: 1 });
  const items = await cursor.lean();
  const quantities = await inventoryFor(items);
  return items.map((item) => productDto(item, quantities.get(String(item._id))));
}

export async function listAdminProducts({ includeArchived = true } = {}) {
  const query = includeArchived ? {} : { isActive: true };
  const [items, stocks] = await Promise.all([
    Product.find(query).populate(populatedProduct).sort({ legacyId: 1, name: 1 }).lean(),
    Inventory.find().select("product quantity").lean(),
  ]);
  const quantities = new Map(stocks.map((item) => [String(item.product), item]));
  return items.map((item) => productDto(item, quantities.get(String(item._id))));
}

export async function findProduct(identifier, { includeArchived = false, session } = {}) {
  const filters = [{ slug: identifier }];
  if (/^[a-f\d]{24}$/i.test(String(identifier))) filters.push({ _id: identifier });
  if (/^\d+$/.test(String(identifier))) filters.push({ legacyId: Number(identifier) });
  const query = Product.findOne({
    $or: filters,
    ...(includeArchived ? {} : { isActive: true }),
  }).populate(populatedProduct);
  if (session) query.session(session);
  const product = await query;
  if (!product) throw new ApiError(404, "PRODUCT_NOT_FOUND", "The requested product was not found.");
  return product;
}

async function inventoryFor(products) {
  if (!products.length) return new Map();
  const rows = await Inventory.find({ product: { $in: products.map((item) => item._id) } }).select("product quantity").lean();
  return new Map(rows.map((row) => [String(row.product), row]));
}

export async function inventoryMap(products) {
  const ids = products.map((item) => item._id);
  const rows = await Inventory.find({ product: { $in: ids } }).select("product quantity").lean();
  return Object.fromEntries(rows.map((item) => [
    products.find((product) => String(product._id) === String(item.product))?.legacyId ?? String(item.product),
    item.quantity,
  ]));
}

export async function upsertNutrition(productId, nutrition, session) {
  const values = {
    servingSize: nutrition.servingSize,
    energyKcal: nutrition.energyKcal,
    proteinG: nutrition.proteinG,
    carbohydratesG: nutrition.carbohydratesG,
    totalSugarsG: nutrition.totalSugarsG,
    addedSugarsG: nutrition.addedSugarsG,
    totalFatG: nutrition.totalFatG,
    saturatedFatG: nutrition.saturatedFatG,
    transFatG: nutrition.transFatG,
    dietaryFibreG: nutrition.dietaryFibreG,
    sodiumMg: nutrition.sodiumMg,
    estimated: nutrition.estimated ?? nutrition.estimate ?? true,
    disclaimer: nutrition.disclaimer,
  };
  return Nutrition.findOneAndUpdate(
    { product: productId },
    { $set: values },
    { upsert: true, returnDocument: "after", runValidators: true, session },
  );
}

export async function updateProductReferences(productId, variants, nutrition, session) {
  const defaultVariant = variants.find((item) => item.isDefault) || variants[0];
  await Product.updateOne({
    _id: productId,
    $or: [{ defaultVariant: { $exists: false } }, { defaultVariant: null }],
  }, { $set: { defaultVariant: defaultVariant._id, nutrition: nutrition._id }, $addToSet: { variants: { $each: variants.map((item) => item._id) } } }, { session });
}

export async function verifyCategory(categoryId, session) {
  const query = Category.findById(categoryId);
  if (session) query.session(session);
  const category = await query;
  if (!category || !category.isActive) throw new ApiError(400, "CATEGORY_UNAVAILABLE", "Choose an active product category.");
  return category;
}

export async function createVariantRecords(productId, variantInputs, session) {
  const variants = [];
  const defaultIndex = variantInputs.findIndex((item) => item.isDefault);
  for (const [index, input] of variantInputs.entries()) {
    const variant = await ProductVariant.findOneAndUpdate(
      { product: productId, label: input.label },
      { $set: { price: input.price, sku: input.sku || undefined, isDefault: index === (defaultIndex < 0 ? 0 : defaultIndex), isActive: true } },
      { upsert: true, returnDocument: "after", runValidators: true, session, setDefaultsOnInsert: true },
    );
    variants.push(variant);
  }
  return variants;
}
