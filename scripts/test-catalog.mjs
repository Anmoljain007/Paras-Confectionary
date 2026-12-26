import assert from "node:assert/strict";
import { products, categories, buildCategories } from "../src/data/products.js";

assert.equal(products.length, 71, "Expected 71 catalogue products.");
assert.equal(new Set(products.map((product) => product.id)).size, products.length, "Product IDs must be unique.");
assert.equal(new Set(products.map((product) => product.slug)).size, products.length, "Product slugs must be unique.");
assert.equal(new Set(products.map((product) => product.image)).size, products.length, "Each product must have a distinct image URL.");
assert.equal(categories.length, 10, "Expected 10 product categories.");
for (const category of categories) {
  assert.ok(category.count >= 5 && category.count <= 10, `${category.name} must contain 5–10 products.`);
  assert.equal(category.published, true, `${category.name} should be visible on the storefront.`);
}
const stagedCategories = buildCategories(products, [...categories.map(({ name, label, icon, image }) => ({ name, label, icon, image })), { name: "Seasonal Specials", label: "A seasonal collection" }]);
assert.equal(stagedCategories.find((category) => category.name === "Seasonal Specials").published, false, "A collection remains off the storefront until it contains five products.");
for (const product of products) {
  assert.ok(product.name.trim(), "Product name is required.");
  assert.ok(Number.isFinite(product.price) && product.price > 0, `${product.name} requires a valid price.`);
  assert.ok(product.image.startsWith("https://images.unsplash.com/"), `${product.name} requires an HTTPS image URL.`);
  assert.ok(Array.isArray(product.sizes) && product.sizes.length > 0, `${product.name} requires at least one approved size/pack option.`);
  assert.ok(product.sizes.every((variant) => Number.isFinite(variant.price) && variant.price > 0), `${product.name} has an invalid size price.`);
}
console.log(`Catalogue checks passed: ${products.length} products, ${categories.length} published categories, 5–10 products per category, unique image URLs and identifiers. Unfinished collections remain unpublished until they reach five products.`);
