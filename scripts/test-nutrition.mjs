import assert from "node:assert/strict";
import { products, categories } from "../src/data/products.js";
import { estimateNutrition } from "../src/data/nutrition.js";

assert.equal(products.length, 71, "The catalogue should contain 71 products.");
assert.equal(categories.length, 10, "The catalogue should contain 10 collections.");
for (const product of products) {
  const n = product.nutrition;
  assert.ok(n, `${product.name} must have nutrition data`);
  assert.ok(n.servingSize, `${product.name} must have a serving size`);
  for (const key of ["energyKcal", "proteinG", "carbohydratesG", "totalSugarsG", "addedSugarsG", "totalFatG", "saturatedFatG", "transFatG", "dietaryFibreG", "sodiumMg"]) {
    assert.equal(typeof n[key], "number", `${product.name} ${key} must be numeric`);
    assert.ok(Number.isFinite(n[key]) && n[key] >= 0, `${product.name} ${key} must be non-negative`);
  }
  assert.ok(n.energyKcal > 0 && n.energyKcal < 1000, `${product.name} calories are outside a useful per-serving range`);
  assert.ok(n.totalSugarsG <= n.carbohydratesG, `${product.name} sugar cannot exceed carbohydrates`);
  assert.equal(n.estimate, true, `${product.name} must be marked as an estimate`);
  assert.match(n.disclaimer, /not laboratory-tested/i);
}
const custom = estimateNutrition("Chocolate Almond Tart", "Cakes", "500 g");
assert.equal(custom.servingSize, "100 g");
assert.ok(custom.energyKcal > 0);
console.log("Nutrition checks passed for all 71 products and new product categories.");
