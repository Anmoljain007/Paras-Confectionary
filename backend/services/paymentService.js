import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import Razorpay from "razorpay";
import mongoose from "mongoose";
import { getConfig } from "../config/env.js";
import { Payment, Order } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { assertOrderAccess, getOrderModel } from "./orderService.js";

function requireRazorpay(config) {
  if (!config.razorpayEnabled) {
    throw new ApiError(503, "PAYMENT_CONFIGURATION_REQUIRED", "Online payment is not configured for this store.");
  }
  return new Razorpay({ key_id: config.RAZORPAY_KEY_ID, key_secret: config.RAZORPAY_KEY_SECRET });
}

export async function createRazorpayOrder(identifier, access, config = getConfig()) {
  const order = await getOrderModel(identifier);
  assertOrderAccess(order, access);
  const razorpay = requireRazorpay(config);
  if (order.paymentMethod !== "RAZORPAY") throw new ApiError(409, "PAYMENT_METHOD_MISMATCH", "This order is not configured for online payment.");
  if (order.status === "CANCELLED") throw new ApiError(409, "ORDER_CANCELLED", "Payment cannot be started for a cancelled order.");
  if (order.paymentStatus === "PAID") throw new ApiError(409, "ALREADY_PAID", "This order has already been paid.");

  const payment = await Payment.findOne({ order: order._id, method: "RAZORPAY" });
  if (!payment) throw new ApiError(409, "PAYMENT_NOT_FOUND", "The payment record for this order is unavailable.");
  if (payment.providerOrderId) {
    return {
      keyId: config.RAZORPAY_KEY_ID,
      providerOrderId: payment.providerOrderId,
      amount: payment.amount * 100,
      currency: payment.currency,
      orderNumber: order.orderNumber,
    };
  }
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: "PENDING", providerOrderId: { $exists: false } },
    { $set: { status: "CREATING" } },
    { returnDocument: "after" },
  );
  if (!claimed) {
    throw new ApiError(409, "PAYMENT_SETUP_IN_PROGRESS", "Payment checkout is already being prepared. Try again shortly.");
  }

  let providerOrder;
  try {
    providerOrder = await razorpay.orders.create({
      amount: payment.amount * 100,
      currency: payment.currency,
      receipt: order.orderNumber,
      notes: { orderNumber: order.orderNumber },
    });
  } catch (error) {
    await Payment.updateOne({ _id: payment._id, status: "CREATING" }, { $set: { status: "PENDING" } });
    console.error(JSON.stringify({
      level: "error",
      message: "Online payment order creation failed.",
      orderNumber: order.orderNumber,
      errorCode: error?.statusCode || error?.code || "PROVIDER_ERROR",
    }));
    throw new ApiError(502, "PAYMENT_PROVIDER_ERROR", "The payment provider could not start checkout. Try again.");
  }
  claimed.providerOrderId = providerOrder.id;
  claimed.status = "CREATED";
  await claimed.save();
  return {
    keyId: config.RAZORPAY_KEY_ID,
    providerOrderId: providerOrder.id,
    amount: providerOrder.amount,
    currency: providerOrder.currency,
    orderNumber: order.orderNumber,
  };
}

export async function verifyRazorpayPayment(identifier, payload, access, config = getConfig()) {
  const order = await getOrderModel(identifier);
  assertOrderAccess(order, access);
  const razorpay = requireRazorpay(config);
  if (order.paymentMethod !== "RAZORPAY") throw new ApiError(409, "PAYMENT_METHOD_MISMATCH", "This order is not configured for online payment.");
  const payment = await Payment.findOne({ order: order._id, providerOrderId: payload.razorpay_order_id });
  if (!payment) throw new ApiError(400, "PAYMENT_ORDER_MISMATCH", "The payment details do not match this order.");
  const expected = createHmac("sha256", config.RAZORPAY_KEY_SECRET)
    .update(`${payload.razorpay_order_id}|${payload.razorpay_payment_id}`)
    .digest();
  const supplied = Buffer.from(payload.razorpay_signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    throw new ApiError(400, "PAYMENT_SIGNATURE_INVALID", "The payment could not be verified.");
  }
  if (order.paymentStatus === "PAID" && payment.providerPaymentId === payload.razorpay_payment_id) {
    return { orderNumber: order.orderNumber, paymentStatus: "PAID" };
  }

  let verifiedPayment;
  try {
    verifiedPayment = await razorpay.payments.fetch(payload.razorpay_payment_id);
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      message: "Online payment verification lookup failed.",
      orderNumber: order.orderNumber,
      errorCode: error?.statusCode || error?.code || "PROVIDER_ERROR",
    }));
    throw new ApiError(502, "PAYMENT_VERIFICATION_UNAVAILABLE", "Payment verification is temporarily unavailable. Do not retry the payment yet.");
  }
  if (
    verifiedPayment.order_id !== payment.providerOrderId ||
    verifiedPayment.amount !== payment.amount * 100 ||
    verifiedPayment.currency !== payment.currency ||
    verifiedPayment.status !== "captured"
  ) {
    throw new ApiError(409, "PAYMENT_NOT_CAPTURED", "The payment provider has not confirmed a captured payment for this order.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const currentOrder = await Order.findById(order._id).session(session);
      const currentPayment = await Payment.findById(payment._id).session(session);
      if (currentOrder.paymentStatus === "PAID" && currentPayment.providerPaymentId === payload.razorpay_payment_id) return;
      if (currentOrder.status === "CANCELLED") throw new ApiError(409, "ORDER_CANCELLED", "This cancelled order cannot be marked as paid.");
      currentPayment.providerPaymentId = payload.razorpay_payment_id;
      currentPayment.status = "PAID";
      currentPayment.verifiedAt = new Date();
      await currentPayment.save({ session });
      currentOrder.paymentStatus = "PAID";
      await currentOrder.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return { orderNumber: order.orderNumber, paymentStatus: "PAID" };
}

export async function processRazorpayWebhook(rawBody, signature, config = getConfig()) {
  if (!config.razorpayEnabled || !config.RAZORPAY_WEBHOOK_SECRET) {
    throw new ApiError(503, "PAYMENT_CONFIGURATION_REQUIRED", "Online payment notifications are not configured for this store.");
  }
  if (!Buffer.isBuffer(rawBody)) {
    throw new ApiError(400, "WEBHOOK_BODY_INVALID", "The payment notification body must be provided as raw JSON.");
  }
  if (typeof signature !== "string" || !/^[a-f\d]{64}$/i.test(signature)) {
    throw new ApiError(400, "WEBHOOK_SIGNATURE_INVALID", "The payment notification could not be verified.");
  }
  const expected = createHmac("sha256", config.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    throw new ApiError(400, "WEBHOOK_SIGNATURE_INVALID", "The payment notification could not be verified.");
  }

  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new ApiError(400, "WEBHOOK_BODY_INVALID", "The payment notification body is invalid.");
  }
  if (event.event !== "payment.captured") return { received: true, processed: false };

  const providerPayment = event.payload?.payment?.entity;
  if (!providerPayment?.id || !providerPayment.order_id) {
    throw new ApiError(400, "WEBHOOK_BODY_INVALID", "The captured payment notification is incomplete.");
  }
  const session = await mongoose.startSession();
  let orderNumber;
  try {
    await session.withTransaction(async () => {
      const payment = await Payment.findOne({
        providerOrderId: providerPayment.order_id,
        method: "RAZORPAY",
      }).session(session);
      if (!payment) throw new ApiError(404, "PAYMENT_ORDER_NOT_FOUND", "The payment order was not found.");
      if (
        Number(providerPayment.amount) !== payment.amount * 100 ||
        providerPayment.currency !== payment.currency ||
        providerPayment.status !== "captured"
      ) {
        throw new ApiError(409, "PAYMENT_DETAILS_MISMATCH", "The captured payment does not match the order.");
      }
      const order = await Order.findById(payment.order).session(session);
      if (!order || order.paymentMethod !== "RAZORPAY") {
        throw new ApiError(409, "PAYMENT_ORDER_MISMATCH", "The payment does not match an online-payment order.");
      }
      orderNumber = order.orderNumber;
      if (payment.status === "PAID" && payment.providerPaymentId === providerPayment.id) return;
      if (payment.providerPaymentId && payment.providerPaymentId !== providerPayment.id) {
        throw new ApiError(409, "PAYMENT_ALREADY_CAPTURED", "A different payment is already recorded for this order.");
      }
      if (order.status === "CANCELLED") {
        throw new ApiError(409, "ORDER_CANCELLED", "A cancelled order cannot be marked as paid.");
      }
      payment.providerPaymentId = providerPayment.id;
      payment.status = "PAID";
      payment.verifiedAt = new Date();
      order.paymentStatus = "PAID";
      await payment.save({ session });
      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
  return { received: true, processed: true, orderNumber };
}
