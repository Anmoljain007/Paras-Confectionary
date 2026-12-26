import { getDefaultVariant } from "./products.js";

/**
 * Rebuild cart line pricing and display fields from the latest catalogue.
 * This prevents a saved bag from using an old price after an administrator
 * edits a product. Removed products are dropped from the bag.
 */
export function repriceCartItems(cartItems = [], products = []) {
  if (!Array.isArray(cartItems) || !Array.isArray(products)) return [];
  const byId = new Map(products.map((product) => [Number(product.id), product]));
  return cartItems.flatMap((item) => {
    const product = byId.get(Number(item?.id));
    if (!product) return [];
    const variants = Array.isArray(product.sizes) && product.sizes.length
      ? product.sizes
      : [getDefaultVariant(product)];
    const selected = variants.find((variant) => variant.label === item.variant)
      || variants.find((variant) => variant.label === product.weight)
      || variants[0];
    if (!selected || !Number.isFinite(Number(selected.price)) || Number(selected.price) <= 0) return [];
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
    return [{
      ...product,
      price: Number(selected.price),
      variant: selected.label,
      itemKey: `${product.id}:${selected.label}`,
      quantity,
    }];
  });
}
