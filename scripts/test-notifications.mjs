import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const publicEndpoint = fileURLToPath(new URL("../netlify/functions/order-alert.mjs", import.meta.url));
const endpointHandler = fileURLToPath(new URL("../netlify/functions/_shared/order-alert-core.mjs", import.meta.url));
const frontendAdapter = fileURLToPath(new URL("../src/services/orderNotifications.js", import.meta.url));
const envExample = readFileSync(new URL("../.env.example", import.meta.url), "utf8");

assert.equal(existsSync(publicEndpoint), false, "Do not deploy an unauthenticated public SMS endpoint.");
assert.equal(existsSync(endpointHandler), false, "Do not retain the unreferenced SMS endpoint handler.");
assert.equal(existsSync(frontendAdapter), false, "Do not call the untrusted SMS endpoint from the frontend.");
assert.doesNotMatch(envExample, /VITE_(?:ORDER_ALERT_ENDPOINT|TWILIO|OWNER_PHONE)/i);
console.log("Notification checks passed: no public SMS endpoint or frontend SMS adapter is present.");
