import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import {
  listAdminCategories,
  listAdminProducts,
  listPublicCategories,
  listPublicProducts,
  productDto,
  findProduct,
  categoryDto,
} from "../services/catalogService.js";
import {
  createCategory,
  createProduct,
  setProductActive,
  setProductStock,
  setCategoryActive,
  updateCategory,
  updateProduct,
} from "../services/catalogAdminService.js";
import { Inventory, Product } from "../models/index.js";

export const getCategories = asyncHandler(async (request, response) => {
  const categories = await listPublicCategories();
  sendData(response, { categories });
});

export const getAdminCategories = asyncHandler(async (_request, response) => {
  const categories = await listAdminCategories();
  sendData(response, { categories });
});

export const getProducts = asyncHandler(async (request, response) => {
  const products = await listPublicProducts({
    category: request.query.category,
    search: typeof request.query.search === "string" ? request.query.search.slice(0, 80) : undefined,
    sort: request.query.sort,
  });
  sendData(response, { products });
});

export const getAdminProducts = asyncHandler(async (request, response) => {
  const products = await listAdminProducts({ includeArchived: request.query.includeArchived !== "false" });
  sendData(response, { products });
});

export const getProduct = asyncHandler(async (request, response) => {
  const product = await findProduct(request.params.id, { includeArchived: request.auth?.role === "admin" });
  const inventory = await Inventory.findOne({ product: product._id }).lean();
  sendData(response, { product: productDto(product.toObject(), inventory) });
});

export const addProduct = asyncHandler(async (request, response) => {
  const product = await createProduct(request.body, request.auth.user._id);
  sendData(response, { product }, 201);
});

export const editProduct = asyncHandler(async (request, response) => {
  const product = await updateProduct(request.params.id, request.body, request.auth.user._id);
  sendData(response, { product });
});

export const archiveProduct = asyncHandler(async (request, response) => {
  const product = await setProductActive(request.params.id, false);
  sendData(response, { product });
});

export const restoreProduct = asyncHandler(async (request, response) => {
  const product = await setProductActive(request.params.id, true);
  sendData(response, { product });
});

export const adjustProductStock = asyncHandler(async (request, response) => {
  const product = await setProductStock(request.params.id, request.body, request.auth.user._id);
  sendData(response, { product });
});

export const addCategory = asyncHandler(async (request, response) => {
  const category = await createCategory(request.body);
  sendData(response, { category: categoryDto(category.toObject(), 0) }, 201);
});

export const editCategory = asyncHandler(async (request, response) => {
  const category = await updateCategory(request.params.id, request.body);
  const count = await Product.countDocuments({ category: category._id, isActive: true });
  sendData(response, { category: categoryDto(category.toObject(), count) });
});

export const archiveCategory = asyncHandler(async (request, response) => {
  const category = await setCategoryActive(request.params.id, false);
  sendData(response, { category: categoryDto(category.toObject(), 0) });
});

export const getAdminInventory = asyncHandler(async (_request, response) => {
  const [products, rows] = await Promise.all([
    Product.find().populate("category", "name").populate("defaultVariant").sort({ legacyId: 1, name: 1 }).lean(),
    Inventory.find().select("product quantity lowStockThreshold updatedAt").lean(),
  ]);
  const byProduct = new Map(rows.map((row) => [String(row.product), row]));
  const inventory = products.map((product) => {
    const stock = byProduct.get(String(product._id)) || { quantity: 0, lowStockThreshold: 3 };
    return {
      productId: product.legacyId ?? String(product._id),
      slug: product.slug,
      name: product.name,
      category: product.category?.name || "",
      price: product.defaultVariant?.price ?? 0,
      quantity: stock.quantity,
      lowStockThreshold: stock.lowStockThreshold,
      isActive: product.isActive,
      updatedAt: stock.updatedAt || product.updatedAt,
    };
  });
  sendData(response, { inventory });
});

export const getInventorySummary = asyncHandler(async (_request, response) => {
  const [products, rows] = await Promise.all([
    Product.find({ isActive: true }).select("_id").lean(),
    Inventory.find().select("product quantity lowStockThreshold").lean(),
  ]);
  const quantityById = new Map(rows.map((row) => [String(row.product), row]));
  const counts = products.reduce((result, product) => {
    const quantity = quantityById.get(String(product._id));
    if (!quantity || quantity.quantity <= 0) result.outOfStock += 1;
    else if (quantity.quantity <= quantity.lowStockThreshold) result.lowStock += 1;
    result.totalProducts += 1;
    return result;
  }, { totalProducts: 0, lowStock: 0, outOfStock: 0 });
  sendData(response, { inventorySummary: counts });
});

