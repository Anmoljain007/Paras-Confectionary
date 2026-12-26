import { getDefaultVariant } from "./products.js";
import { estimateNutrition, formatNutritionSummary } from "./nutrition.js";

const positivePrice = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
};

/**
 * Bring older browser-saved catalogue records forward without losing owner edits.
 * Built-in products receive the refreshed image and one approved base-size price.
 * A one-off custom image (including a locally uploaded WebP) is preserved.
 */
export function migrateProductCatalog(defaultProducts, legacyProducts) {
  if (!Array.isArray(legacyProducts) || legacyProducts.length === 0) return defaultProducts;
  const defaultsById = new Map(defaultProducts.map((product) => [Number(product.id), product]));
  const legacyImageCounts = new Map();
  for (const item of legacyProducts) {
    const image = String(item?.image || "");
    if (image) legacyImageCounts.set(image, (legacyImageCounts.get(image) || 0) + 1);
  }

  const seenIds = new Set();
  const migrated = legacyProducts.filter((item) => item && Number.isInteger(Number(item.id)) && Number(item.id) > 0).map((legacy) => {
    const id = Number(legacy.id);
    const base = defaultsById.get(id);
    if (!base) {
      seenIds.add(id);
      const nutrition = legacy.nutrition || estimateNutrition(legacy.name, legacy.category, legacy.weight);
      return { ...legacy, id, nutrition, calories: legacy.calories || formatNutritionSummary(nutrition) };
    }
    seenIds.add(id);
    const price = positivePrice(legacy.price, base.price);
    const weight = String(legacy.weight || base.weight);
    const legacyImage = String(legacy.image || "");
    const preserveCustomImage = Boolean(legacyImage) && (legacyImage.startsWith("data:image/webp;base64,") || legacyImageCounts.get(legacyImage) === 1);
    const image = preserveCustomImage ? legacyImage : base.image;
    return {
      ...base,
      ...legacy,
      id,
      slug: String(legacy.slug || base.slug),
      price,
      weight,
      image,
      images: [image],
      nutrition: legacy.nutrition || base.nutrition || estimateNutrition(base.name, base.category, weight),
      calories: legacy.calories || base.calories || formatNutritionSummary(legacy.nutrition || base.nutrition),
      // Earlier versions calculated unapproved pack prices automatically.
      // Keep one base variant until the owner enters an approved price list.
      sizes: [{ label: weight, price }],
    };
  });

  for (const product of defaultProducts) {
    if (!seenIds.has(Number(product.id))) migrated.push(product);
  }
  return migrated;
}

export function migrateCategoryEntries(defaultEntries, legacyEntries) {
  if (!Array.isArray(legacyEntries)) return defaultEntries;
  const legacyByName = new Map();
  for (const entry of legacyEntries) {
    if (!entry || typeof entry.name !== "string" || !entry.name.trim()) continue;
    const key = entry.name.trim().toLowerCase();
    if (!legacyByName.has(key)) legacyByName.set(key, entry);
  }

  const usedLegacy = new Set();
  const mergedDefaults = defaultEntries.map((base) => {
    const key = base.name.toLowerCase();
    const legacy = legacyByName.get(key);
    if (legacy) usedLegacy.add(key);
    return {
      ...base,
      ...(legacy || {}),
      name: base.name,
      label: String(legacy?.label || base.label || "A Paras collection").slice(0, 80),
      icon: String(legacy?.icon || base.icon || "✦").slice(0, 8),
      image: String(legacy?.image || base.image || "/dessert-placeholder.svg"),
    };
  });
  const customEntries = [...legacyByName.entries()]
    .filter(([key]) => !usedLegacy.has(key))
    .map(([, entry]) => ({
      name: entry.name.trim(),
      label: String(entry.label || "A Paras collection").slice(0, 80),
      icon: String(entry.icon || "✦").slice(0, 8),
      image: String(entry.image || "/dessert-placeholder.svg"),
    }));
  return [...mergedDefaults, ...customEntries];
}

export function migrateCartItems(legacyItems, products) {
  if (!Array.isArray(legacyItems)) return [];
  const productsById = new Map(products.map((product) => [Number(product.id), product]));
  const migrated = new Map();
  for (const legacy of legacyItems) {
    const product = productsById.get(Number(legacy?.id));
    if (!product) continue;
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(legacy.quantity) || 1)));
    const savedVariant = product.sizes?.find((variant) => variant.label === legacy.variant);
    const selected = savedVariant || getDefaultVariant(product);
    const itemKey = `${product.id}:${selected.label}`;
    const existing = migrated.get(itemKey);
    migrated.set(itemKey, {
      ...product,
      price: selected.price,
      variant: selected.label,
      itemKey,
      quantity: Math.min(99, (existing?.quantity || 0) + quantity),
    });
  }
  return [...migrated.values()];
}
