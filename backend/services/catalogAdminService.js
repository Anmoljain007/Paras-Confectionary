import mongoose from "mongoose";
import { Category, Inventory, InventoryTransaction, Product, ProductVariant } from "../models/index.js";
import { estimateNutrition } from "../../src/data/nutrition.js";
import { ApiError } from "../utils/apiError.js";
import { slugify } from "../utils/slugify.js";
import {
  createVariantRecords,
  findProduct,
  productDto,
  upsertNutrition,
  verifyCategory,
} from "./catalogService.js";

async function adjustStock(product, quantity, actor, note, session) {
  const existing = await Inventory.findOne({ product: product._id }).session(session);
  const before = existing?.quantity || 0;
  const inventory = existing
    ? await Inventory.findOneAndUpdate(
      { _id: existing._id },
      { $set: { quantity } },
      { returnDocument: "after", runValidators: true, session },
    )
    : await Inventory.create([{ product: product._id, quantity, lowStockThreshold: 3 }], { session }).then(([item]) => item);
  if (quantity !== before) {
    await InventoryTransaction.create([{
      product: product._id,
      actor,
      kind: existing ? "ADMIN_ADJUSTMENT" : "INITIAL",
      delta: quantity - before,
      before,
      after: quantity,
      note,
    }], { session });
  }
  return inventory;
}

function generatedNutrition(input, categoryName, variant) {
  const supplied = input.nutrition;
  if (supplied) return supplied;
  return estimateNutrition(input.name, categoryName, variant?.label || "");
}

export async function createProduct(input, actor) {
  const session = await mongoose.startSession();
  let productId;
  try {
    await session.withTransaction(async () => {
      const category = await verifyCategory(input.categoryId, session);
      const categoryCount = await Product.countDocuments({ category: category._id, isActive: true }).session(session);
      if (categoryCount >= 10) throw new ApiError(409, "CATEGORY_PRODUCT_LIMIT", "A category can have at most ten active products.");
      const slug = input.slug || slugify(input.name);
      const [product] = await Product.create([{
        ...(input.legacyId ? { legacyId: input.legacyId } : {}),
        ...(input.sku ? { sku: input.sku } : {}),
        slug,
        name: input.name,
        category: category._id,
        badge: input.badge,
        description: input.description,
        ingredients: input.ingredients,
        allergens: input.allergens,
        image: input.image,
        images: input.images.length ? input.images : [input.image],
        note: input.note,
        isActive: input.isActive,
      }], { session });
      productId = product._id;
      const variants = await createVariantRecords(product._id, input.variants, session);
      const defaultVariant = variants.find((variant) => variant.isDefault) || variants[0];
      product.variants = variants.map((variant) => variant._id);
      product.defaultVariant = defaultVariant._id;
      const nutrition = await upsertNutrition(product._id, generatedNutrition(input, category.name, defaultVariant), session);
      product.nutrition = nutrition._id;
      await product.save({ session });
      await adjustStock(product, input.stock ?? 0, actor, "Initial inventory set by administrator.", session);
    });
    const product = await findProduct(String(productId), { includeArchived: true });
    const stock = await Inventory.findOne({ product: product._id }).lean();
    return productDto(product.toObject(), stock);
  } finally {
    await session.endSession();
  }
}

export async function updateProduct(identifier, input, actor) {
  const session = await mongoose.startSession();
  let productId;
  try {
    await session.withTransaction(async () => {
      const product = await findProduct(identifier, { includeArchived: true, session });
      productId = product._id;
      let category = product.category;
      if (input.categoryId) {
        category = await verifyCategory(input.categoryId, session);
        if (String(category._id) !== String(product.category._id) && product.isActive) {
          const [sourceCount, destinationCount] = await Promise.all([
            Product.countDocuments({ category: product.category._id, isActive: true }).session(session),
            Product.countDocuments({ category: category._id, isActive: true }).session(session),
          ]);
          if (sourceCount <= 5) throw new ApiError(409, "CATEGORY_PRODUCT_MINIMUM", "A category must keep at least five active products.");
          if (destinationCount >= 10) throw new ApiError(409, "CATEGORY_PRODUCT_LIMIT", "A category can have at most ten active products.");
        }
      }
      const changes = {};
      for (const field of ["name", "badge", "description", "ingredients", "allergens", "image", "images", "note", "isActive"]) {
        if (input[field] !== undefined) changes[field] = input[field];
      }
      if (input.sku !== undefined) changes.sku = input.sku || undefined;
      if (input.images && input.images.length === 0 && input.image) changes.images = [input.image];
      if (input.categoryId) changes.category = category._id;
      if (input.isActive === false && product.isActive) {
        const categoryCount = await Product.countDocuments({ category: product.category._id, isActive: true }).session(session);
        if (categoryCount <= 5) throw new ApiError(409, "CATEGORY_PRODUCT_MINIMUM", "A category must keep at least five active products.");
      }
      if (input.isActive === true && !product.isActive) {
        const categoryCount = await Product.countDocuments({ category: category._id, isActive: true }).session(session);
        if (categoryCount >= 10) throw new ApiError(409, "CATEGORY_PRODUCT_LIMIT", "A category can have at most ten active products.");
      }
      if (input.slug) changes.slug = input.slug;
      else if (input.name) changes.slug = `${slugify(input.name)}-${product.legacyId || String(product._id).slice(-6)}`;

      if (input.variants) {
        const variants = await createVariantRecords(product._id, input.variants, session);
        await ProductVariant.updateMany(
          { product: product._id, _id: { $nin: variants.map((variant) => variant._id) } },
          { $set: { isActive: false } },
          { session },
        );
        changes.variants = variants.map((variant) => variant._id);
        changes.defaultVariant = (variants.find((variant) => variant.isDefault) || variants[0])._id;
      }
      if (input.nutrition) {
        const nutrition = await upsertNutrition(product._id, input.nutrition, session);
        changes.nutrition = nutrition._id;
      }
      Object.assign(product, changes);
      await product.save({ session });
      if (input.stock !== undefined) {
        await adjustStock(product, input.stock, actor, "Administrator updated product stock.", session);
      }
    });
    const product = await findProduct(String(productId), { includeArchived: true });
    const stock = await Inventory.findOne({ product: product._id }).lean();
    return productDto(product.toObject(), stock);
  } finally {
    await session.endSession();
  }
}

export async function setProductActive(identifier, isActive) {
  const product = await findProduct(identifier, { includeArchived: true });
  if (product.isActive !== isActive) {
    const count = await Product.countDocuments({ category: product.category._id, isActive: true });
    if (!isActive && count <= 5) throw new ApiError(409, "CATEGORY_PRODUCT_MINIMUM", "A category must keep at least five active products.");
    if (isActive && count >= 10) throw new ApiError(409, "CATEGORY_PRODUCT_LIMIT", "A category can have at most ten active products.");
  }
  product.isActive = isActive;
  await product.save();
  const stock = await Inventory.findOne({ product: product._id }).lean();
  return productDto(product.toObject(), stock);
}

export async function setProductStock(identifier, input, actor) {
  const session = await mongoose.startSession();
  let productId;
  try {
    await session.withTransaction(async () => {
      const product = await findProduct(identifier, { includeArchived: true, session });
      productId = product._id;
      await adjustStock(product, input.quantity, actor, input.note || "Admin stock adjustment", session);
    });
    const product = await findProduct(String(productId), { includeArchived: true });
    const stock = await Inventory.findOne({ product: product._id }).lean();
    return productDto(product.toObject(), stock);
  } finally {
    await session.endSession();
  }
}

export async function createCategory(input) {
  const slug = slugify(input.name);
  const category = await Category.create({ ...input, slug });
  return category;
}

export async function updateCategory(identifier, input) {
  if (!mongoose.Types.ObjectId.isValid(identifier)) throw new ApiError(404, "CATEGORY_NOT_FOUND", "The requested category was not found.");
  const category = await Category.findById(identifier);
  if (!category) throw new ApiError(404, "CATEGORY_NOT_FOUND", "The requested category was not found.");
  if (input.name !== undefined) {
    category.name = input.name;
    category.slug = slugify(input.name);
  }
  for (const field of ["label", "icon", "image", "sortOrder", "isActive"]) {
    if (input[field] !== undefined) category[field] = input[field];
  }
  await category.save();
  return category;
}

export async function setCategoryActive(identifier, isActive) {
  if (!mongoose.Types.ObjectId.isValid(identifier)) throw new ApiError(404, "CATEGORY_NOT_FOUND", "The requested category was not found.");
  const category = await Category.findById(identifier);
  if (!category) throw new ApiError(404, "CATEGORY_NOT_FOUND", "The requested category was not found.");
  if (!isActive) {
    const activeProducts = await Product.countDocuments({ category: category._id, isActive: true });
    if (activeProducts) throw new ApiError(409, "CATEGORY_NOT_EMPTY", "Move or archive the category's active products before archiving it.");
  }
  category.isActive = isActive;
  await category.save();
  return category;
}
