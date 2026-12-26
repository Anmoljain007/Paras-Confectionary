import assert from "node:assert/strict";
import { products } from "../src/data/products.js";
import { repriceCartItems } from "../src/data/cartPricing.js";

const original = products[0];
const savedCart = [{
  ...original,
  name: "Old product name",
  image: "https://images.unsplash.com/old-image",
  price: 500,
  variant: original.weight,
  itemKey: `${original.id}:${original.weight}`,
  quantity: 2,
}];

const edited = { ...original, name: "Updated Chocolate Cake", price: 825, image: "https://images.unsplash.com/new-image", sizes: [{ label: "1 kg", price: 825 }] };
const repriced = repriceCartItems(savedCart, [edited]);
assert.equal(repriced.length, 1);
assert.equal(repriced[0].name, "Updated Chocolate Cake");
assert.equal(repriced[0].price, 825);
assert.equal(repriced[0].image, "https://images.unsplash.com/new-image");
assert.equal(repriced[0].quantity, 2);
assert.equal(repriced[0].itemKey, `${edited.id}:1 kg`);

const changedVariant = { ...edited, weight: "500 g", sizes: [{ label: "500 g", price: 460 }] };
const migratedVariant = repriceCartItems(savedCart, [changedVariant]);
assert.equal(migratedVariant[0].variant, "500 g");
assert.equal(migratedVariant[0].price, 460);
assert.equal(repriceCartItems(savedCart, []).length, 0, "Removed products should not remain purchasable in cart.");

console.log("Cart repricing checks passed: updated price/name/image applied, quantities preserved, changed variants normalized, removed products dropped.");
