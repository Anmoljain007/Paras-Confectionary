import "dotenv/config";
import { z } from "zod";

const secret = z.string().min(32, "Must contain at least 32 characters.");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required."),
  CLIENT_URL: z.string().min(1).default("http://localhost:5173"),
  JWT_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  ADMIN_ID: z.string().min(1).default("PARAS-ADMIN-001"),
  ADMIN_EMAIL: z.email().optional().or(z.literal("")),
  ADMIN_INITIAL_PASSWORD: z.string().optional().default(""),
  DEFAULT_PRODUCT_STOCK: z.coerce.number().int().min(0).max(999).default(0),
  ORDER_IDEMPOTENCY_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("7d"),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
  CLOUDINARY_API_KEY: z.string().optional().default(""),
  CLOUDINARY_API_SECRET: z.string().optional().default(""),
  WHATSAPP_ACCESS_TOKEN: z.string().optional().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(""),
  WHATSAPP_BUSINESS_ACCOUNT_ID: z.string().optional().default(""),
  WHATSAPP_API_VERSION: z.string().default("v23.0"),
  WHATSAPP_ORDER_TEMPLATE_NAME: z.string().optional().default(""),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().default("en"),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),
});

let cached;

export function getConfig() {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map(({ path, message }) => `${path.join(".")}: ${message}`).join("; ");
    throw new Error(`Backend environment configuration is invalid: ${details}`);
  }
  const value = parsed.data;
  const clientOrigins = value.CLIENT_URL.split(",").map((origin) => origin.trim()).filter(Boolean);
  if (clientOrigins.some((origin) => {
    try {
      const parsedOrigin = new URL(origin);
      return parsedOrigin.origin !== origin || !["http:", "https:"].includes(parsedOrigin.protocol);
    } catch {
      return true;
    }
  })) {
    throw new Error("CLIENT_URL must be a comma-separated list of exact http(s) origins without paths.");
  }
  if (value.NODE_ENV === "production" && (!value.COOKIE_SECURE || value.COOKIE_SECURE === "false")) {
    throw new Error("COOKIE_SECURE=true is required in production.");
  }
  if (value.ADMIN_INITIAL_PASSWORD && value.ADMIN_INITIAL_PASSWORD.length < 14) {
    throw new Error("ADMIN_INITIAL_PASSWORD must be at least 14 characters when configured.");
  }
  cached = Object.freeze({
    ...value,
    clientOrigins,
    cookieSecure: value.NODE_ENV === "production" || value.COOKIE_SECURE === "true",
    whatsappEnabled: Boolean(
      value.WHATSAPP_ACCESS_TOKEN &&
      value.WHATSAPP_PHONE_NUMBER_ID &&
      value.WHATSAPP_ORDER_TEMPLATE_NAME
    ),
    cloudinaryEnabled: Boolean(value.CLOUDINARY_CLOUD_NAME && value.CLOUDINARY_API_KEY && value.CLOUDINARY_API_SECRET),
    razorpayEnabled: Boolean(value.RAZORPAY_KEY_ID && value.RAZORPAY_KEY_SECRET && value.RAZORPAY_WEBHOOK_SECRET),
  });
  return cached;
}

export function resetConfigForTests() {
  cached = undefined;
}
