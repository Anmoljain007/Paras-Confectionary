import assert from "node:assert/strict";
import { categories, products } from "../src/data/products.js";
import {
  adjustInventoryForItems,
  createInitialInventory,
  findStockShortage,
  getRequestedProductQuantities,
} from "../src/data/inventory.js";

assert.equal(products.length, 71, "The catalogue should contain 71 products.");
assert.equal(categories.length, 10, "The catalogue should contain 10 categories.");

let inventory = createInitialInventory(products, null, []);
assert.ok(products.every((product) => inventory[product.id] === 10), "Every product should start with 10 units.");

const productId = products[0].id;
for (let orderNumber = 1; orderNumber <= 10; orderNumber += 1) {
  const shortage = findStockShortage([{ id: productId, quantity: 1 }], inventory, { [productId]: inventory[productId] > 0 });
  assert.equal(shortage, null, `Unit order ${orderNumber} should be accepted.`);
  inventory = adjustInventoryForItems(inventory, [{ id: productId, quantity: 1 }], -1);
}
assert.equal(inventory[productId], 0, "Ten one-unit orders should consume all ten units.");
assert.ok(findStockShortage([{ id: productId, quantity: 1 }], inventory, { [productId]: false }), "The eleventh unit should be rejected.");

inventory = adjustInventoryForItems(inventory, [{ id: productId, quantity: 1 }], 1);
assert.equal(inventory[productId], 1, "Cancelling an order should restore its units.");

const mixedVariants = [
  { id: productId, itemKey: `${productId}:small`, quantity: 6 },
  { id: productId, itemKey: `${productId}:large`, quantity: 5 },
];
assert.equal(getRequestedProductQuantities(mixedVariants)[productId], 11, "Different variants must share the same product stock pool.");
assert.equal(findStockShortage(mixedVariants, { [productId]: 10 }, { [productId]: true }).requested, 11, "Variant quantities must be aggregated before checkout.");

const paused = findStockShortage([{ id: productId, quantity: 1 }], { [productId]: 10 }, { [productId]: false });
assert.equal(paused.reason, "unavailable", "A manually paused listing must not be orderable.");

const restoredFromHistory = createInitialInventory(products, null, [{ status: "Received", items: [{ id: productId, quantity: 4 }] }]);
assert.equal(restoredFromHistory[productId], 6, "When inventory storage is new, existing active orders should be reflected.");

console.log("Inventory checks passed:");
console.log("- 71 products across 10 categories");
console.log("- 10 starting units per product");
console.log("- 10 one-unit orders consume stock; the next order is blocked");
console.log("- Cancellation restores the ordered quantity");
console.log("- Different variants share one product stock pool");
console.log("- Paused listings are blocked");
console.log("- Existing order history is reflected in first-time inventory setup");
