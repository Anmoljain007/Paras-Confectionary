export const DEFAULT_PRODUCT_STOCK = 10;
export const MAX_PRODUCT_STOCK = 999;

export function normalizeStock(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(MAX_PRODUCT_STOCK, Math.max(0, Math.floor(parsed)));
}

export function createInitialInventory(products, savedInventory, orders = []) {
  const previouslyOrdered = {};
  for (const order of orders) {
    if (order?.status === "Cancelled" || order?.stockRestored) continue;
    for (const item of order?.items || []) {
      if (!item?.id) continue;
      previouslyOrdered[item.id] = (previouslyOrdered[item.id] || 0) + Math.max(0, Number(item.quantity) || 0);
    }
  }

  return Object.fromEntries(products.map((product) => {
    const hasSavedValue = savedInventory && Object.prototype.hasOwnProperty.call(savedInventory, product.id);
    const startingValue = hasSavedValue
      ? savedInventory[product.id]
      : Math.max(0, DEFAULT_PRODUCT_STOCK - (previouslyOrdered[product.id] || 0));
    return [product.id, normalizeStock(startingValue)];
  }));
}

export function getRequestedProductQuantities(items = []) {
  return items.reduce((totals, item) => {
    if (!item?.id) return totals;
    totals[item.id] = (totals[item.id] || 0) + Math.max(0, Number(item.quantity) || 0);
    return totals;
  }, {});
}

export function findStockShortage(items, inventory = {}, availability = {}) {
  const requested = getRequestedProductQuantities(items);
  for (const [id, quantity] of Object.entries(requested)) {
    const available = normalizeStock(inventory[id]);
    if (availability[id] === false || quantity > available) {
      return { id, requested: quantity, available, reason: availability[id] === false ? "unavailable" : "insufficient-stock" };
    }
  }
  return null;
}

export function adjustInventoryForItems(inventory = {}, items = [], direction = -1) {
  const next = { ...inventory };
  const quantities = getRequestedProductQuantities(items);
  for (const [id, quantity] of Object.entries(quantities)) {
    next[id] = normalizeStock((Number(next[id]) || 0) + quantity * direction);
  }
  return next;
}
