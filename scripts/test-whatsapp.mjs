import assert from "node:assert/strict";
import { buildWhatsAppOrderMessage, buildWhatsAppOrderUrl, STORE_WHATSAPP_NUMBER, STORE_WHATSAPP_DISPLAY } from "../src/services/whatsappOrders.js";

assert.equal(STORE_WHATSAPP_NUMBER, "917819853356");
assert.equal(STORE_WHATSAPP_DISPLAY, "+91 78198 53356");
const order = {
  id: "PAR-TEST-WA-001", createdAt: "2026-12-26T00:00:00.000Z", orderType: "delivery", status: "Received",
  customer: { name: "Asha Jain", phone: "+919876543210", email: "asha@example.com" },
  deliveryAddress: { address: "12 Main Road", landmark: "Near Jain Sthanak", city: "Kandhla", state: "Uttar Pradesh", pincode: "247775" },
  items: [{ id: 1, name: "Chocolate Truffle Cake", quantity: 2, variant: "1 kg", price: 699 }],
  subtotal: 1398, delivery: 0, total: 1398, payment: "cod",
};
const message = buildWhatsAppOrderMessage(order);
for (const value of ["PAR-TEST-WA-001", "Asha Jain", "+919876543210", "asha@example.com", "12 Main Road", "Chocolate Truffle Cake", "2 ×", "₹1,398"]) {
  assert.ok(message.includes(value), `WhatsApp order message should include ${value}`);
}
const url = buildWhatsAppOrderUrl(order);
assert.ok(url.startsWith("https://wa.me/917819853356?text="));
assert.ok(decodeURIComponent(url).includes("Asha Jain"));
assert.throws(() => buildWhatsAppOrderMessage(null), TypeError);
assert.throws(() => buildWhatsAppOrderUrl({ id: "x", items: [] }), TypeError);

const dineInMessage = buildWhatsAppOrderMessage({
  ...order, orderType: "dine-in", deliveryAddress: null,
  dineIn: { tableNumber: "T-03", guests: 3, visitDate: "2026-12-27", visitTime: "06:00 PM" },
});
assert.match(dineInMessage, /DINE-IN/);
assert.match(dineInMessage, /T-03/);
assert.match(dineInMessage, /06:00 PM/);
const longOrderMessage = buildWhatsAppOrderMessage({
  ...order,
  items: Array.from({ length: 35 }, (_, index) => ({
    id: index + 1, name: `Product ${index + 1}`, quantity: 1, variant: "1 piece", price: 10,
  })),
});
assert.match(longOrderMessage, /1 × Product 1 /);
assert.match(longOrderMessage, /1 × Product 35 /);
assert.doesNotMatch(longOrderMessage, /more item\(s\)/);
console.log("WhatsApp contact and order-sharing checks passed.");
