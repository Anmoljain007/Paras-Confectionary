import assert from "node:assert/strict";
import { canTransitionOrderStatus, hasTableConflict, isPastVisitTime, toMinutes } from "../src/data/orderRules.js";

assert.equal(canTransitionOrderStatus("Received", "Confirmed"), true);
assert.equal(canTransitionOrderStatus("Received", "Completed"), false);
assert.equal(canTransitionOrderStatus("Ready", "Completed"), true);
assert.equal(canTransitionOrderStatus("Completed", "Cancelled"), false);
assert.equal(toMinutes("12:00 AM"), 0);
assert.equal(toMinutes("12:00 PM"), 720);
assert.equal(toMinutes("07:30 PM"), 1170);

const now = new Date(2026, 11, 26, 14, 30);
assert.equal(isPastVisitTime("2026-12-26", "02:00 PM", now), true);
assert.equal(isPastVisitTime("2026-12-26", "03:00 PM", now), false);
assert.equal(isPastVisitTime("2026-12-27", "10:00 AM", now), false);
assert.equal(isPastVisitTime("2026-12-25", "08:00 PM", now), true);

const orders = [{ id: "PAR-1", orderType: "dine-in", status: "Confirmed", dineIn: { tableNumber: "Table 01", visitDate: "2026-12-27", visitTime: "10:00 AM" } }];
const booking = { tableNumber: "Table 01", visitDate: "2026-12-27", visitTime: "10:00 AM" };
assert.equal(hasTableConflict(orders, booking), true);
assert.equal(hasTableConflict(orders, booking, "PAR-1"), false);
assert.equal(hasTableConflict([{ ...orders[0], status: "Cancelled" }], booking), false);
assert.equal(hasTableConflict(orders, { ...booking, tableNumber: "Table 02" }), false);

console.log("Store workflow tests passed (13 assertions).");
