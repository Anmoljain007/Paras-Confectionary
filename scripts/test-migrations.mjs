import assert from "node:assert/strict";
import { products as defaults, categories as defaultCategories } from "../src/data/products.js";
import { migrateCartItems, migrateCategoryEntries, migrateProductCatalog } from "../src/data/migrations.js";

const legacy = defaults.map((product, index) => ({
  ...product,
  image: index === 0 || index === 2 ? "https://images.unsplash.com/shared-old-photo" : product.image,
  images: [product.image],
  sizes: [{ label: "Mini", price: Math.round(product.price * 0.5) }, { label: "Party", price: product.price * 2 }],
}));
legacy[0].name = "Owner Edited Cake Name";
legacy[0].price = 575;
delete legacy[0].nutrition;
const customLegacyProduct = { id: 999, name: "Custom Dessert", category: "Cakes", price: 499, weight: "500 g", image: "/custom.webp" };
legacy.push(customLegacyProduct);
legacy[1].image = "data:image/webp;base64,UklGRg==";
legacy[1].weight = "500 g";

const migrated = migrateProductCatalog(defaults, legacy);
assert.equal(migrated.length, defaults.length + 1);
assert.ok(migrated[0].nutrition?.energyKcal > 0, "older built-in products receive the new nutrition estimate");
assert.ok(migrated.at(-1).nutrition?.energyKcal > 0, "custom legacy products receive a nutrition estimate");
assert.equal(migrated[0].name, "Owner Edited Cake Name");
assert.equal(migrated[0].price, 575);
assert.equal(migrated[0].image, defaults[0].image, "shared legacy product photos are replaced by refreshed catalog images");
assert.equal(migrated[0].sizes.length, 1, "unapproved generated size prices are removed");
assert.equal(migrated[1].image, "data:image/webp;base64,UklGRg==", "unique owner-uploaded image is preserved");
assert.equal(migrated[1].weight, "500 g");

const categories = migrateCategoryEntries(defaultCategories, [{ name: "Cakes", label: "Owner collection", image: "/cakes.webp" }]);
assert.equal(categories[0].label, "Owner collection");
assert.equal(categories[0].image, "/cakes.webp");

const cart = migrateCartItems([
  { id: defaults[0].id, name: "Old cake name", image: "old.jpg", price: 1, variant: "Party", quantity: 2 },
  { id: defaults[0].id, variant: "Mini", quantity: 1 },
], migrated);
assert.equal(cart.length, 1, "removed legacy variants merge into the current approved base size");
assert.equal(cart[0].quantity, 3);
assert.equal(cart[0].image, migrated[0].image);
assert.equal(cart[0].price, migrated[0].price);
assert.equal(cart[0].variant, migrated[0].weight);

console.log("Browser data migration checks passed: owner edits preserved, duplicate photos refreshed, legacy pack pricing removed, nutrition fields added, cart normalized.");
