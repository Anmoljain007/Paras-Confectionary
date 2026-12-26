import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const [cake, home, app, vite] = await Promise.all([
  readFile(new URL("../src/components/CakeScene.jsx", import.meta.url), "utf8"),
  readFile(new URL("../src/pages/HomePage.jsx", import.meta.url), "utf8"),
  readFile(new URL("../src/App.jsx", import.meta.url), "utf8"),
  readFile(new URL("../vite.config.js", import.meta.url), "utf8"),
]);
const model = await stat(new URL("../public/models/paras-signature-chocolate-cake.glb", import.meta.url));
assert.ok(model.size > 1_000_000, "Signature cake GLB should be present and non-empty");
assert.match(home, /lazy\(\(\)\s*=>\s*import\(["']\.\.\/components\/CakeScene\.jsx["']\)\)/, "3D scene should be loaded lazily with the homepage");
assert.match(cake, /frameloop=\{visible && pageVisible && !reducedMotion \? "always" : "demand"\}/, "3D animation must pause when off-screen or when reduced motion is preferred");
assert.match(cake, /elapsed\.current \+= safeDelta \* 1\.85/, "Cake motion should use the refined animation cadence");
assert.match(cake, /MathUtils\.damp\(group\.current\.rotation\.y, targetY, 5\.8/, "Cake should respond more quickly to pointer and scroll input");
assert.match(app, /const HomePage = lazy\(/, "Pages should use route-level code splitting");
assert.match(vite, /codeSplitting:\s*\{\s*groups:/, "Vendor chunk groups should be configured for the production build");
console.log("Performance checks passed: lazy 3D loading, scene visibility pause, faster motion, model asset and vendor chunk configuration.");
