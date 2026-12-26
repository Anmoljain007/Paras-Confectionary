import { createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";
import {
  IdempotencyRecord,
  Inventory,
  InventoryTransaction,
  NotificationLog,
  Order,
  OrderItem,
  Payment,
  Reservation,
} from "../models/index.js";
import { getConfig } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";
import { normalizeIndianPhone } from "../utils/phone.js";
import { canTransitionOrderStatus, displayOrderStatus } from "../utils/orderStatus.js";
import { createReservation, cancelReservation } from "./reservationService.js";
import { findProduct } from "./catalogService.js";

const FREE_DELIVERY_THRESHOLD = 999;
const DELIVERY_CHARGE = 50;

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

function orderNumber() {
  return `PAR-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

function orderDto(order, items = [], reservation = null) {
  const record = order.toObject ? order.toObject() : order;
  return {
    id: record.orderNumber,
    orderNumber: record.orderNumber,
    databaseId: String(record._id),
    status: displayOrderStatus(record.status),
    statusCode: record.status,
    orderType: record.orderType === "DINE_IN" ? "dine-in" : "delivery",
    customer: {
      name: record.customer.name,
      phone: record.customer.phone,
      email: record.customer.email || "",
      whatsappOptIn: Boolean(record.customer.whatsappOptIn),
    },
    items: items.map((item) => ({
      id: item.productId,
      productId: item.productId,
      name: item.name,
      category: item.category,
      image: item.image,
      variant: item.variantLabel,
      weight: item.variantLabel,
      price: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    subtotal: record.subtotal,
    delivery: record.delivery,
    total: record.total,
    paymentMethod: record.paymentMethod.toLowerCase(),
    payment: record.paymentMethod.toLowerCase(),
    paymentStatus: record.paymentStatus.toLowerCase(),
    deliveryAddress: record.deliveryAddress || null,
    dineIn: record.dineIn || null,
    reservation: reservation ? {
      id: String(reservation._id),
      tableNumber: reservation.table?.number || record.dineIn?.tableNumber,
      guests: reservation.guests,
      visitDate: reservation.visitDate,
      visitTime: reservation.visitTime,
      startsAt: reservation.startsAt,
      endsAt: reservation.endsAt,
      status: reservation.status,
    } : null,
    history: (record.history || []).map((item) => ({
      status: displayOrderStatus(item.status),
      statusCode: item.status,
      time: item.time,
      note: item.note,
    })),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

async function calculateOrderItems(inputItems, session) {
  const items = [];
  let subtotal = 0;
  for (const input of inputItems) {
    const product = await findProduct(String(input.productId), { session });
    if (!product.category?.isActive) throw new ApiError(409, "PRODUCT_UNAVAILABLE", `${product.name} is not currently available.`);
    const variant = product.variants.find((candidate) =>
      candidate.isActive && (candidate.label === input.variant || String(candidate._id) === input.variant)
    );
    if (!variant) throw new ApiError(409, "VARIANT_UNAVAILABLE", `The selected size for ${product.name} is no longer available.`);
    const lineTotal = variant.price * input.quantity;
    subtotal += lineTotal;
    items.push({
      product,
      variant,
      quantity: input.quantity,
      lineTotal,
      snapshot: {
        product: product._id,
        variant: variant._id,
        productId: product.legacyId ?? String(product._id),
        sku: variant.sku || product.sku || "",
        name: product.name,
        category: product.category.name,
        image: product.image,
        variantLabel: variant.label,
        unitPrice: variant.price,
        quantity: input.quantity,
        lineTotal,
      },
    });
  }
  return { items, subtotal };
}

async function recordStockReservation(items, order, actor, session) {
  for (const item of items) {
    const inventory = await Inventory.findOne({ product: item.product._id }).session(session);
    if (!inventory || inventory.quantity < item.quantity) {
      throw new ApiError(409, "INSUFFICIENT_STOCK", `${item.product.name} does not have enough stock for this order.`);
    }
    const before = inventory.quantity;
    inventory.quantity -= item.quantity;
    await inventory.save({ session });
    await InventoryTransaction.create([{
      product: item.product._id,
      order: order._id,
      actor,
      kind: "ORDER_RESERVED",
      delta: -item.quantity,
      before,
      after: inventory.quantity,
      note: `Reserved for order ${order.orderNumber}.`,
    }], { session });
  }
}

function notificationStatus(order, config) {
  if (!order.customer.whatsappOptIn) return "SKIPPED_NO_CONSENT";
  return config.whatsappEnabled ? "PENDING" : "CONFIGURATION_REQUIRED";
}

export async function placeOrder(input, {
  user = null,
  guestSessionId,
  idempotencyKey,
  config = getConfig(),
} = {}) {
  if (!idempotencyKey || !/^[A-Za-z0-9._:-]{16,128}$/.test(idempotencyKey)) {
    throw new ApiError(400, "IDEMPOTENCY_KEY_REQUIRED", "A valid Idempotency-Key header is required.");
  }
  const paymentMethod = input.payment.toUpperCase();
  if (paymentMethod === "RAZORPAY" && !config.razorpayEnabled) {
    throw new ApiError(503, "PAYMENT_CONFIGURATION_REQUIRED", "Online payment is not configured. Choose cash on delivery or pay at the café.");
  }
  if (!user && !guestSessionId) throw new ApiError(500, "GUEST_SESSION_REQUIRED", "The guest checkout session could not be started.");
  const normalizedPhone = normalizeIndianPhone(input.customer.phone);
  if (!normalizedPhone) throw new ApiError(400, "INVALID_PHONE", "Enter a valid Indian mobile number.");

  const scope = user ? `user:${user._id}` : `guest:${guestSessionId}`;
  const requestHash = digest(JSON.stringify(input));
  const uniqueOrderKey = digest(`${scope}:${idempotencyKey}`);
  const expiresAt = new Date(Date.now() + config.ORDER_IDEMPOTENCY_TTL_HOURS * 60 * 60 * 1000);

  const previous = await IdempotencyRecord.findOne({ scope, key: idempotencyKey, expiresAt: { $gt: new Date() } }).lean();
  if (previous) {
    if (previous.requestHash !== requestHash) throw new ApiError(409, "IDEMPOTENCY_KEY_REUSED", "Use a new idempotency key for a different order.");
    return { order: previous.responseBody, status: previous.responseStatus, replayed: true };
  }

  const session = await mongoose.startSession();
  let responseBody;
  let responseStatus = 201;
  try {
    await session.withTransaction(async () => {
      const duplicate = await IdempotencyRecord.findOne({ scope, key: idempotencyKey, expiresAt: { $gt: new Date() } }).session(session);
      if (duplicate) {
        if (duplicate.requestHash !== requestHash) throw new ApiError(409, "IDEMPOTENCY_KEY_REUSED", "Use a new idempotency key for a different order.");
        responseBody = duplicate.responseBody;
        responseStatus = duplicate.responseStatus;
        return;
      }

      await IdempotencyRecord.deleteMany({ scope, key: idempotencyKey, expiresAt: { $lte: new Date() } }, { session });
      const { items, subtotal } = await calculateOrderItems(input.items, session);
      const delivery = input.orderType.toLowerCase() === "delivery" && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_CHARGE : 0;
      const customer = {
        name: input.customer.name,
        phone: normalizedPhone,
        email: input.customer.email || user?.email || "",
        whatsappOptIn: input.customer.whatsappOptIn,
      };
      const order = await Order.create([{
        orderNumber: orderNumber(),
        ...(user ? { user: user._id } : { guestSessionId }),
        idempotencyKey: uniqueOrderKey,
        orderType: input.orderType.toLowerCase() === "delivery" ? "DELIVERY" : "DINE_IN",
        customer,
        ...(input.deliveryAddress ? { deliveryAddress: input.deliveryAddress } : {}),
        ...(input.dineIn ? { dineIn: input.dineIn } : {}),
        subtotal,
        delivery,
        total: subtotal + delivery,
        paymentMethod,
        paymentStatus: "PENDING",
        history: [{ status: "RECEIVED", time: new Date(), note: "Order placed." }],
      }], { session }).then(([created]) => created);

      await recordStockReservation(items, order, user?._id, session);
      const savedItems = await OrderItem.create(
        items.map((item) => ({ ...item.snapshot, order: order._id })),
        { session, ordered: true },
      );
      order.items = savedItems.map((item) => item._id);

      let reservation = null;
      if (input.dineIn) {
        const result = await createReservation({
          ...input.dineIn,
          tableNumber: String(input.dineIn.tableNumber),
          customer,
          userId: user?._id || null,
          guestSessionId: user ? null : guestSessionId,
          orderId: order._id,
          session,
        });
        reservation = result.reservation;
        order.reservation = reservation._id;
        order.dineIn.tableNumber = result.table.number;
        order.dineIn.visitTime = reservation.visitTime;
      }
      await order.save({ session });
      await Payment.create([{
        order: order._id,
        method: paymentMethod,
        amount: order.total,
        status: "PENDING",
      }], { session });
      await NotificationLog.create([{
        order: order._id,
        provider: "WHATSAPP",
        event: "ORDER_CREATED",
        status: notificationStatus(order, config),
      }], { session });
      responseBody = orderDto(order, savedItems, reservation);
      await IdempotencyRecord.create([{
        scope,
        key: idempotencyKey,
        requestHash,
        responseStatus,
        responseBody,
        expiresAt,
      }], { session });
    });
  } catch (error) {
    if (error?.code === 11000) {
      const raced = await IdempotencyRecord.findOne({ scope, key: idempotencyKey, expiresAt: { $gt: new Date() } }).lean();
      if (raced) {
        if (raced.requestHash !== requestHash) throw new ApiError(409, "IDEMPOTENCY_KEY_REUSED", "Use a new idempotency key for a different order.");
        return { order: raced.responseBody, status: raced.responseStatus, replayed: true };
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return { order: responseBody, status: responseStatus, replayed: false };
}

function orderQuery(identifier) {
  const selectors = [{ orderNumber: identifier }];
  if (/^[a-f\d]{24}$/i.test(String(identifier))) selectors.push({ _id: identifier });
  return { $or: selectors };
}

export async function findOrder(identifier, { user, guestSessionId, isAdmin = false } = {}) {
  const order = await Order.findOne(orderQuery(identifier))
    .populate({ path: "items" })
    .populate({ path: "reservation", populate: { path: "table", select: "number" } });
  if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "The requested order was not found.");
  if (!isAdmin) {
    const ownedByUser = user && String(order.user) === String(user._id);
    const ownedByGuest = !order.user && guestSessionId && order.guestSessionId === guestSessionId;
    if (!ownedByUser && !ownedByGuest) throw new ApiError(404, "ORDER_NOT_FOUND", "The requested order was not found.");
  }
  return orderDto(order, order.items, order.reservation);
}

export async function listOrders({ user, guestSessionId, isAdmin = false, limit = 100 } = {}) {
  if (!isAdmin && !user && !guestSessionId) return [];
  const query = isAdmin
    ? {}
    : user ? { user: user._id } : { guestSessionId };
  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .limit(Math.min(Math.max(Number(limit) || 100, 1), 100))
    .populate("items")
    .populate({ path: "reservation", populate: { path: "table", select: "number" } });
  return orders.map((order) => orderDto(order, order.items, order.reservation));
}

export async function transitionOrder(identifier, nextStatus, { actor, isAdmin = false, user, guestSessionId, note = "" } = {}) {
  const session = await mongoose.startSession();
  let orderId;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne(orderQuery(identifier)).session(session);
      if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "The requested order was not found.");
      orderId = order._id;
      const ownedByUser = user && String(order.user) === String(user._id);
      const ownedByGuest = !order.user && guestSessionId && order.guestSessionId === guestSessionId;
      if (!isAdmin && !ownedByUser && !ownedByGuest) throw new ApiError(404, "ORDER_NOT_FOUND", "The requested order was not found.");
      if (order.status === nextStatus) return;
      if (!canTransitionOrderStatus(order.status, nextStatus)) {
        throw new ApiError(409, "INVALID_ORDER_TRANSITION", `An order cannot move from ${order.status} to ${nextStatus}.`);
      }
      if (!isAdmin && nextStatus !== "CANCELLED") {
        throw new ApiError(403, "FORBIDDEN", "Customers may only cancel an eligible order.");
      }
      if (nextStatus === "CANCELLED") {
        if (order.paymentStatus === "PAID" && order.paymentMethod === "RAZORPAY") {
          throw new ApiError(409, "REFUND_REQUIRED", "This paid order cannot be cancelled until its online payment has been refunded.");
        }
        const paymentSetup = await Payment.findOne({
          order: order._id,
          status: { $in: ["CREATING", "CREATED", "AUTHORIZED"] },
        }).session(session);
        if (paymentSetup) {
          throw new ApiError(409, "PAYMENT_ACTION_IN_PROGRESS", "Online checkout has already started. Contact the store before cancelling this order.");
        }
        if (!order.stockRestored) {
          const items = await OrderItem.find({ order: order._id }).session(session);
          for (const item of items) {
            const inventory = await Inventory.findOne({ product: item.product }).session(session);
            if (!inventory || inventory.quantity + item.quantity > 999) {
              throw new ApiError(409, "INVENTORY_RESTORE_FAILED", "Stock could not be restored safely; contact the store administrator.");
            }
            const before = inventory.quantity;
            inventory.quantity += item.quantity;
            await inventory.save({ session });
            await InventoryTransaction.create([{
              product: item.product,
              order: order._id,
              actor,
              kind: "ORDER_CANCELLED",
              delta: item.quantity,
              before,
              after: inventory.quantity,
              note: `Restored after order ${order.orderNumber} was cancelled.`,
            }], { session });
          }
          order.stockRestored = true;
        }
        if (order.reservation) await cancelReservation(order.reservation, session);
        await Payment.updateMany({ order: order._id, status: { $in: ["PENDING", "CREATED", "AUTHORIZED"] } }, { $set: { status: "FAILED", failureCode: "ORDER_CANCELLED" } }, { session });
      }
      if (nextStatus === "COMPLETED" && order.reservation) {
        await Reservation.updateOne({ _id: order.reservation, status: "CONFIRMED" }, { $set: { status: "COMPLETED" } }, { session });
      }
      order.status = nextStatus;
      order.history.push({ status: nextStatus, time: new Date(), note, ...(actor ? { actor } : {}) });
      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return findOrder(String(orderId), { isAdmin: true });
}

export async function getOrderModel(identifier) {
  const order = await Order.findOne(orderQuery(identifier));
  if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "The requested order was not found.");
  return order;
}

export function assertOrderAccess(order, { user, guestSessionId, isAdmin = false } = {}) {
  if (isAdmin) return;
  const ownedByUser = user && String(order.user) === String(user._id);
  const ownedByGuest = !order.user && guestSessionId && order.guestSessionId === guestSessionId;
  if (!ownedByUser && !ownedByGuest) throw new ApiError(404, "ORDER_NOT_FOUND", "The requested order was not found.");
}
