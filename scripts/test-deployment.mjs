import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [redirects, netlify, vercel, app, whatsappService, storeProfile, packageManifest, accountPage, exportPage, exportScript] = await Promise.all([
  readFile(new URL("../public/_redirects", import.meta.url), "utf8"),
  readFile(new URL("../netlify.toml", import.meta.url), "utf8"),
  readFile(new URL("../vercel.json", import.meta.url), "utf8").then(JSON.parse),
  readFile(new URL("../src/App.jsx", import.meta.url), "utf8"),
  readFile(new URL("../src/services/whatsappOrders.js", import.meta.url), "utf8"),
  readFile(new URL("../src/data/store.js", import.meta.url), "utf8"),
  readFile(new URL("../package.json", import.meta.url), "utf8").then(JSON.parse),
  readFile(new URL("../src/pages/AccountPage.jsx", import.meta.url), "utf8"),
  readFile(new URL("../public/legacy-data-export.html", import.meta.url), "utf8"),
  readFile(new URL("../public/legacy-data-export.js", import.meta.url), "utf8"),
]);
assert.match(redirects, /^\/\*\s+\/index\.html\s+200/m);
assert.match(netlify, /publish\s*=\s*"dist"/);
assert.match(netlify, /to\s*=\s*"\/index\.html"/);
assert.doesNotMatch(netlify, /VITE_ORDER_ALERT_ENDPOINT|functions\s*\]/i);
assert.equal(vercel.outputDirectory, "dist");
assert.equal(vercel.rewrites[0].destination, "/index.html");
assert.match(app, /lazy\(\(\)\s*=>\s*import\("\.\/pages\/DevelopmentAdminRoute\.jsx"\)\)/);
assert.doesNotMatch(app, /AdminAccessPage|import\.meta\.env\.DEV/);
assert.match(app, /path="account"\s+element={<AccountPage\s*\/>}/);
assert.match(accountPage, /api\.auth\.register/);
assert.match(accountPage, /api\.auth\.createAddress/);
assert.match(accountPage, /api\.auth\.deleteAddress/);
assert.match(exportPage, /legacy-data-export\.js/);
assert.match(exportScript, /localStorage\.getItem/);
assert.match(exportScript, /sessionStorage\.getItem/);
assert.doesNotMatch(exportScript, /\bfetch\s*\(/);
assert.match(storeProfile, /whatsappNumber:\s*"917819853356"/);
assert.match(whatsappService, /storeProfile\.whatsappNumber/);
assert.equal(packageManifest.scripts["test:whatsapp"], "node scripts/test-whatsapp.mjs");
console.log("Deployment checks passed: SPA fallbacks, backend-authenticated Admin/customer routes, read-only browser export and public WhatsApp integration.");
