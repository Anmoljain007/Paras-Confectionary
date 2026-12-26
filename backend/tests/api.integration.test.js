import { createHmac } from "node:crypto";
import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const paymentFetch = vi.hoisted(() => vi.fn());
vi.mock("razorpay", () => ({
  default: class RazorpayTestClient {
    constructor() {
      this.orders = { create: vi.fn() };
      this.payments = { fetch: paymentFetch };
    }
  },
}));

import { createApp } from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { getConfig, resetConfigForTests } from "../config/env.js";
import {
  Category,
  Inventory,
  InventoryTransaction,
  Nutrition,
  Order,
  Payment,
  Product,
  ProductVariant,
  RefreshSession,
  Reservation,
  Role,
  Table,
  User,
} from "../models/index.js";
import { verifyRazorpayPayment } from "../services/paymentService.js";
import { uploadProductImage } from "../services/uploadService.js";

const ORIGIN = "http://localhost:5173";
const orderInput = (productId = 1, overrides = {}) => ({
  customer: { name: "Test Customer", phone: "9876543210", whatsappOptIn: false },
  orderType: "delivery",
  payment: "cod",
  deliveryAddress: {
    address: "12 Test Street",
    city: "Meerut",
    state: "Uttar Pradesh",
    pincode: "250001",
  },
  items: [{ productId, variant: "1 piece", quantity: 1 }],
  ...overrides,
});

let mongo;
let config;
let app;

async function seedDatabase(stock = 10) {
  const [customerRole, adminRole] = await Role.create([
    { slug: "customer", name: "Customer", permissions: [] },
    { slug: "admin", name: "Administrator", permissions: ["catalog:write"] },
  ]);
  const category = await Category.create({
    name: "Test Treats",
    slug: "test-treats",
    label: "Test collection",
    icon: "✦",
    image: "/dessert-placeholder.svg",
    sortOrder: 1,
  });
  for (let id = 1; id <= 5; id += 1) {
    const product = await Product.create({
      legacyId: id,
      sku: `TEST-${id}`,
      slug: `test-treat-${id}`,
      name: `Test Treat ${id}`,
      category: category._id,
      description: `A test confectionery item number ${id}.`,
      image: "https://images.example.test/treat.jpg",
      images: ["https://images.example.test/treat.jpg"],
    });
    const variant = await ProductVariant.create({
      product: product._id,
      label: "1 piece",
      price: 100,
      isDefault: true,
    });
    const nutrition = await Nutrition.create({
      product: product._id,
      servingSize: "1 piece",
      energyKcal: 220,
      proteinG: 3,
      carbohydratesG: 30,
      totalSugarsG: 12,
      addedSugarsG: 8,
      totalFatG: 9,
      saturatedFatG: 4,
      transFatG: 0,
      dietaryFibreG: 1,
      sodiumMg: 100,
      estimated: true,
      disclaimer: "Illustrative test nutrition estimate only.",
    });
    product.variants = [variant._id];
    product.defaultVariant = variant._id;
    product.nutrition = nutrition._id;
    await product.save();
    await Inventory.create({ product: product._id, quantity: id === 1 ? stock : 10, lowStockThreshold: 2 });
  }
  await Table.create({ number: "1", capacity: 4 });
  const adminPassword = await bcrypt.hash("Admin-Test-Password-123!", 12);
  await User.create({
    name: "Test Admin",
    adminId: "PARAS-ADMIN-001",
    passwordHash: adminPassword,
    role: adminRole._id,
  });
  return { customerRole, adminRole, category };
}

async function clearDatabase() {
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
}

async function createAgent() {
  const agent = request.agent(app);
  const response = await agent.get("/api/v1/auth/csrf").expect(200);
  return { agent, csrfToken: response.body.data.csrfToken };
}

function write(agent, csrfToken, method, path) {
  return agent[method](path)
    .set("Origin", ORIGIN)
    .set("X-CSRF-Token", csrfToken);
}

async function loginAdmin(agent, csrfToken) {
  await write(agent, csrfToken, "post", "/api/v1/auth/login")
    .send({ identifier: "paras-admin-001", password: "Admin-Test-Password-123!" })
    .expect(200);
}

beforeAll(async () => {
  process.env.MONGOMS_VERSION = "7.0.14";
  process.env.MONGOMS_DOWNLOAD_PROGRESS = "false";
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  process.env.NODE_ENV = "test";
  process.env.MONGODB_URI = mongo.getUri();
  process.env.CLIENT_URL = ORIGIN;
  process.env.JWT_SECRET = "test-access-secret-with-at-least-32-characters";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-with-at-least-32-characters";
  process.env.COOKIE_SECURE = "false";
  process.env.DEFAULT_PRODUCT_STOCK = "0";
  resetConfigForTests();
  config = getConfig();
  await connectDatabase(config.MONGODB_URI);
  await Promise.all(Object.values(mongoose.models).map((model) => model.createIndexes()));
  app = createApp(config);
});

beforeEach(async () => {
  paymentFetch.mockReset();
  await clearDatabase();
  await seedDatabase();
});

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
  resetConfigForTests();
});

describe("HTTP API", () => {
  it("serves a liveness check and requires authentication for administrator APIs", async () => {
    await request(app).get("/api/v1/health").expect(200);
    await request(app).get("/api/v1/admin/products").expect(401);
  });

  it("registers customers with a hashed password and rotates refresh sessions", async () => {
    const { agent, csrfToken } = await createAgent();
    const registerResponse = await write(agent, csrfToken, "post", "/api/v1/auth/register")
      .send({
        name: "New Customer",
        email: "new@example.test",
        phone: "9876543210",
        password: "a-secure-test-password",
      })
      .expect(201);
    expect(registerResponse.body.data.user.role).toBe("customer");
    expect(await User.countDocuments()).toBe(2);
    const user = await User.findOne({ email: "new@example.test" }).select("+passwordHash");
    expect(user.passwordHash).not.toBe("a-secure-test-password");
    expect(await RefreshSession.countDocuments({ user: user._id, revokedAt: null })).toBe(1);

    const refreshResponse = await write(agent, csrfToken, "post", "/api/v1/auth/refresh").send({}).expect(200);
    expect(refreshResponse.body.data.user.id).toBe(String(user._id));
    expect(await RefreshSession.countDocuments({ user: user._id, revokedAt: null })).toBe(1);
    expect(await RefreshSession.countDocuments({ user: user._id, revokedAt: { $ne: null } })).toBe(1);
  });

  it("lets a signed-in customer manage only their own profile and saved addresses", async () => {
    const { agent, csrfToken } = await createAgent();
    await write(agent, csrfToken, "post", "/api/v1/auth/register")
      .send({
        name: "Address Customer",
        email: "address@example.test",
        phone: "9876543210",
        password: "a-secure-test-password",
      })
      .expect(201);

    const profile = await write(agent, csrfToken, "patch", "/api/v1/auth/profile")
      .send({ name: "Updated Customer", email: "address@example.test", phone: "9876543211" })
      .expect(200);
    expect(profile.body.data.user.name).toBe("Updated Customer");

    const firstAddress = await write(agent, csrfToken, "post", "/api/v1/auth/addresses")
      .send({
        label: "Home",
        recipientName: "Updated Customer",
        phone: "9876543211",
        address: "12 Test Street",
        city: "Meerut",
        state: "Uttar Pradesh",
        pincode: "250001",
      })
      .expect(201);
    expect(firstAddress.body.data.address.isDefault).toBe(true);

    const secondAddress = await write(agent, csrfToken, "post", "/api/v1/auth/addresses")
      .send({
        label: "Work",
        recipientName: "Updated Customer",
        phone: "9876543211",
        address: "34 Office Road",
        city: "Meerut",
        state: "Uttar Pradesh",
        pincode: "250002",
        isDefault: true,
      })
      .expect(201);
    expect((await agent.get("/api/v1/auth/addresses").expect(200)).body.data.addresses.map((item) => item.isDefault)).toEqual([true, false]);

    await write(agent, csrfToken, "delete", `/api/v1/auth/addresses/${secondAddress.body.data.address.id}`)
      .expect(200);
    const remaining = (await agent.get("/api/v1/auth/addresses").expect(200)).body.data.addresses;
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe(firstAddress.body.data.address.id);
    expect(remaining[0].isDefault).toBe(true);
  });

  it("serves only published catalogue data and protects product management", async () => {
    const publicResponse = await request(app).get("/api/v1/categories").expect(200);
    expect(publicResponse.body.data.categories).toHaveLength(1);
    expect(publicResponse.body.data.categories[0].count).toBe(5);
    const productsResponse = await request(app).get("/api/v1/products?search=Treat%203").expect(200);
    expect(productsResponse.body.data.products.map((item) => item.id)).toEqual([3]);

    const { agent, csrfToken } = await createAgent();
    await loginAdmin(agent, csrfToken);
    const inventory = await agent.get("/api/v1/admin/inventory").expect(200);
    expect(inventory.body.data.inventory).toHaveLength(5);
    const adjustment = await write(agent, csrfToken, "put", "/api/v1/products/1/stock")
      .send({ quantity: 4, note: "Verified physical count" })
      .expect(200);
    expect(adjustment.body.data.product.stockQuantity).toBe(4);
    expect(await InventoryTransaction.countDocuments({ kind: "ADMIN_ADJUSTMENT" })).toBe(1);
  });

  it("prices orders from the catalogue, rejects overselling, replays idempotently, and restores stock on cancellation", async () => {
    const { agent, csrfToken } = await createAgent();
    const body = orderInput(1, { items: [{ productId: 1, variant: "1 piece", quantity: 11 }] });
    await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "oversell-attempt-0001")
      .send(body)
      .expect(409);
    expect((await Inventory.findOne().sort({ product: 1 })).quantity).toBe(10);

    const accepted = orderInput(1, { items: [{ productId: 1, variant: "1 piece", quantity: 2 }] });
    const created = await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "accepted-order-key-0001")
      .send(accepted)
      .expect(201);
    expect(created.body.data.order.subtotal).toBe(200);
    expect(created.body.data.order.delivery).toBe(50);
    expect(created.body.data.order.total).toBe(250);
    expect(await InventoryTransaction.countDocuments({ kind: "ORDER_RESERVED", before: { $gt: 0 } })).toBe(1);
    const replay = await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "accepted-order-key-0001")
      .send(accepted)
      .expect(201);
    expect(replay.body.data.replayed).toBe(true);
    expect(replay.body.data.order.orderNumber).toBe(created.body.data.order.orderNumber);
    await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "accepted-order-key-0001")
      .send(orderInput(1))
      .expect(409);
    expect(await Order.countDocuments()).toBe(1);
    expect((await Inventory.findOne({ product: (await Product.findOne({ legacyId: 1 }))._id })).quantity).toBe(8);

    const cancelled = await write(agent, csrfToken, "post", `/api/v1/orders/${created.body.data.order.orderNumber}/cancel`)
      .send({})
      .expect(200);
    expect(cancelled.body.data.order.statusCode).toBe("CANCELLED");
    expect((await Inventory.findOne({ product: (await Product.findOne({ legacyId: 1 }))._id })).quantity).toBe(10);
    await write(agent, csrfToken, "post", `/api/v1/orders/${created.body.data.order.orderNumber}/cancel`)
      .send({})
      .expect(200);
    expect(await InventoryTransaction.countDocuments({ kind: "ORDER_CANCELLED" })).toBe(1);
  });

  it("rejects writes without CSRF and does not report unconfigured online payments as success", async () => {
    await request(app)
      .post("/api/v1/orders")
      .set("Origin", ORIGIN)
      .set("Idempotency-Key", "csrf-test-order-key-001")
      .send(orderInput())
      .expect(403);
    const { agent, csrfToken } = await createAgent();
    await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "razorpay-test-order-key-01")
      .send(orderInput(1, { payment: "razorpay" }))
      .expect(503);
    expect(await Order.countDocuments()).toBe(0);
  });

  it("locks overlapping table slots and rejects past reservation requests", async () => {
    const { agent, csrfToken } = await createAgent();
    const date = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const first = orderInput(1, {
      orderType: "dine-in",
      payment: "at_cafe",
      deliveryAddress: undefined,
      dineIn: { tableNumber: "1", guests: 2, visitDate: date, visitTime: "10:00 AM" },
    });
    await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "first-table-reservation-01")
      .send(first)
      .expect(201);
    const second = orderInput(2, {
      orderType: "dine-in",
      payment: "at_cafe",
      deliveryAddress: undefined,
      dineIn: { tableNumber: "1", guests: 2, visitDate: date, visitTime: "10:30 AM" },
    });
    await write(agent, csrfToken, "post", "/api/v1/orders")
      .set("Idempotency-Key", "second-table-reservation-01")
      .send(second)
      .expect(409);
    expect(await Reservation.countDocuments({ status: "CONFIRMED" })).toBe(1);
    const availability = await request(app)
      .get(`/api/v1/reservations/availability?visitDate=${date}&visitTime=10%3A30%20AM&guests=2`)
      .expect(200);
    expect(availability.body.data.tables).toHaveLength(0);
    await request(app)
      .get("/api/v1/reservations/availability?visitDate=2000-01-01&visitTime=10%3A00%20AM&guests=2")
      .expect(400);
  });

  it("verifies captured online payments by signature and provider response", async () => {
    const product = await Product.findOne({ legacyId: 1 });
    const order = await Order.create({
      orderNumber: "PAR-TEST-PAYMENT",
      idempotencyKey: "payment-verification-test-key",
      orderType: "DELIVERY",
      customer: { name: "Test Customer", phone: "+919876543210" },
      deliveryAddress: { address: "12 Test Street", city: "Meerut", state: "Uttar Pradesh", pincode: "250001" },
      items: [],
      subtotal: 100,
      delivery: 50,
      total: 150,
      paymentMethod: "RAZORPAY",
      paymentStatus: "PENDING",
      history: [{ status: "RECEIVED", time: new Date() }],
    });
    const payment = await Payment.create({
      order: order._id,
      method: "RAZORPAY",
      status: "CREATED",
      amount: 150,
      currency: "INR",
      providerOrderId: "order_provider_123",
    });
    expect(product).toBeTruthy();
    const paymentId = "pay_provider_456";
    paymentFetch.mockResolvedValue({
      order_id: payment.providerOrderId,
      amount: 15000,
      currency: "INR",
      status: "captured",
    });
    const secret = "razorpay-test-secret";
    const signature = createHmac("sha256", secret).update(`${payment.providerOrderId}|${paymentId}`).digest("hex");
    const result = await verifyRazorpayPayment(
      order.orderNumber,
      { razorpay_order_id: payment.providerOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature },
      { isAdmin: true },
      {
        razorpayEnabled: true,
        RAZORPAY_KEY_ID: "rzp_test_key",
        RAZORPAY_KEY_SECRET: secret,
        RAZORPAY_WEBHOOK_SECRET: "webhook-test-secret",
      },
    );
    expect(result.paymentStatus).toBe("PAID");
    expect((await Order.findById(order._id)).paymentStatus).toBe("PAID");
    expect((await Payment.findById(payment._id)).providerPaymentId).toBe(paymentId);
  });

  it("authenticates Razorpay webhooks against the raw body and processes captured events idempotently", async () => {
    const order = await Order.create({
      orderNumber: "PAR-TEST-WEBHOOK",
      idempotencyKey: "payment-webhook-test-key",
      orderType: "DELIVERY",
      customer: { name: "Test Customer", phone: "+919876543210" },
      deliveryAddress: { address: "12 Test Street", city: "Meerut", state: "Uttar Pradesh", pincode: "250001" },
      items: [],
      subtotal: 100,
      delivery: 50,
      total: 150,
      paymentMethod: "RAZORPAY",
      paymentStatus: "PENDING",
      history: [{ status: "RECEIVED", time: new Date() }],
    });
    const payment = await Payment.create({
      order: order._id,
      method: "RAZORPAY",
      status: "CREATED",
      amount: 150,
      currency: "INR",
      providerOrderId: "order_webhook_123",
    });
    const webhookSecret = "razorpay-webhook-test-secret";
    const webhookApp = createApp({
      ...config,
      razorpayEnabled: true,
      RAZORPAY_WEBHOOK_SECRET: webhookSecret,
    });
    const body = Buffer.from(JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_webhook_456",
            order_id: payment.providerOrderId,
            amount: 15000,
            currency: "INR",
            status: "captured",
          },
        },
      },
    }));
    const signature = createHmac("sha256", webhookSecret).update(body).digest("hex");

    await request(webhookApp)
      .post("/api/v1/webhooks/razorpay")
      .type("application/json")
      .set("X-Razorpay-Signature", "0".repeat(64))
      .send(body.toString("utf8"))
      .expect(400);
    expect((await Order.findById(order._id)).paymentStatus).toBe("PENDING");

    const accepted = await request(webhookApp)
      .post("/api/v1/webhooks/razorpay")
      .type("application/json")
      .set("X-Razorpay-Signature", signature)
      .send(body.toString("utf8"));
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);
    expect(accepted.body.data.processed).toBe(true);
    expect((await Order.findById(order._id)).paymentStatus).toBe("PAID");
    expect((await Payment.findById(payment._id)).providerPaymentId).toBe("pay_webhook_456");

    await request(webhookApp)
      .post("/api/v1/webhooks/razorpay")
      .type("application/json")
      .set("X-Razorpay-Signature", signature)
      .send(body.toString("utf8"))
      .expect(200);
    expect(await Payment.countDocuments({ order: order._id, status: "PAID" })).toBe(1);
  });

  it("rejects invalid image contents before contacting Cloudinary", async () => {
    await expect(uploadProductImage(
      { buffer: Buffer.from("not an image") },
      { cloudinaryEnabled: true, CLOUDINARY_CLOUD_NAME: "test", CLOUDINARY_API_KEY: "test", CLOUDINARY_API_SECRET: "test" },
    )).rejects.toMatchObject({ status: 415, code: "UNSUPPORTED_IMAGE_TYPE" });
    await expect(uploadProductImage(
      { buffer: Buffer.from("not an image") },
      { cloudinaryEnabled: false },
    )).rejects.toMatchObject({ status: 503, code: "UPLOAD_CONFIGURATION_REQUIRED" });
  });
});
