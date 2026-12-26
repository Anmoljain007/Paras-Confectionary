import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import { getConfig } from "./config/env.js";
import { csrfProtection } from "./middleware/csrf.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/limits.js";
import { requestId } from "./middleware/requestId.js";
import apiRoutes from "./routes/index.js";

export function createApp(config = getConfig()) {
  const app = express();
  const csrf = csrfProtection(config);
  app.locals.config = config;
  app.disable("x-powered-by");
  app.set("trust proxy", config.NODE_ENV === "production" ? 1 : false);
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }));
  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, false);
      if (!config.clientOrigins.includes(origin)) {
        callback(null, false);
        return;
      }
      callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-CSRF-Token", "Idempotency-Key", "X-Razorpay-Signature"],
    exposedHeaders: ["X-Request-Id"],
    maxAge: 600,
  }));
  app.use(requestId);
  app.use("/api/v1/webhooks/razorpay", express.raw({ type: "application/json", limit: "100kb" }));
  app.use(express.json({ limit: "1mb", strict: true }));
  app.use(cookieParser());
  app.use("/api/v1", apiLimiter);
  app.use("/api/v1", (request, response, next) => {
    if (request.path.startsWith("/webhooks/")) return next();
    return csrf(request, response, next);
  });
  app.use("/api/v1", apiRoutes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
