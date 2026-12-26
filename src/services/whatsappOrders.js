import { storeProfile } from "../data/store.js";

export const STORE_WHATSAPP_NUMBER = storeProfile.whatsappNumber;
export const STORE_WHATSAPP_DISPLAY = storeProfile.whatsappDisplay;
export const STORE_WHATSAPP_URL = storeProfile.whatsappUrl;

const safeText = (value, fallback = "Not provided") => String(value ?? fallback).replace(/[\r\n\t]+/g, " ").trim().slice(0, 240) || fallback;
const money = (value) => `₹${Math.max(0, Number(value) || 0).toLocaleString("en-IN")}`;
const dateText = (value) => {
  if (!value) return "Not recorded";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? safeText(value) : parsed.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

export function buildWhatsAppOrderMessage(order) {
  if (!order?.id || !Array.isArray(order.items) || order.items.length === 0) {
    throw new TypeError("A saved order with at least one item is required.");
  }
  const customer = order.customer || {};
  const dineIn = order.orderType === "dine-in";
  const lines = [
    `New order for ${storeProfile.name}`,
    `Order number: ${safeText(order.id)}`,
    `Placed: ${dateText(order.createdAt)}`,
    "",
    "CUSTOMER DETAILS",
    `Name: ${safeText(customer.name)}`,
    `Mobile: ${safeText(customer.phone)}`,
    `Email: ${safeText(customer.email, "Not provided")}`,
    "",
    `ORDER TYPE: ${dineIn ? "DINE-IN" : "HOME DELIVERY"}`,
  ];

  if (dineIn) {
    lines.push(
      `Table: ${safeText(order.dineIn?.tableNumber)}`,
      `Guests: ${safeText(order.dineIn?.guests)}`,
      `Visit date: ${safeText(order.dineIn?.visitDate)}`,
      `Arrival time: ${safeText(order.dineIn?.visitTime)}`,
    );
  } else {
    const address = order.deliveryAddress || {};
    lines.push(
      `Address: ${safeText(address.address)}`,
      `Landmark: ${safeText(address.landmark, "None")}`,
      `City: ${safeText(address.city)}`,
      `State: ${safeText(address.state)}`,
      `PIN code: ${safeText(address.pincode)}`,
    );
  }

  lines.push("", "ORDER ITEMS");
  for (const item of order.items) {
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
    const unitPrice = Math.max(0, Number(item.price) || 0);
    lines.push(`${quantity} × ${safeText(item.name, "Product")} (${safeText(item.variant || item.weight, "Standard")}) — ${money(unitPrice * quantity)}`);
  }
  lines.push(
    "",
    `Subtotal: ${money(order.subtotal)}`,
    `Delivery: ${dineIn ? "Not applicable" : money(order.delivery)}`,
    `Total payable: ${money(order.total)}`,
    `Payment: ${order.payment === "cod" ? (dineIn ? "Pay at café" : "Cash on delivery") : safeText(order.payment)}`,
    "",
    "Please confirm this order. Thank you.",
  );
  return lines.join("\n");
}

export function buildWhatsAppOrderUrl(order) {
  return `${STORE_WHATSAPP_URL}?text=${encodeURIComponent(buildWhatsAppOrderMessage(order))}`;
}
