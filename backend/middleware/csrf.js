import { randomBytes, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { ApiError } from "../utils/apiError.js";

export const CSRF_COOKIE = "paras_csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function createCsrfToken() {
  return randomBytes(32).toString("base64url");
}

export function csrfCookieOptions(config) {
  return {
    httpOnly: false,
    secure: config.cookieSecure,
    sameSite: config.cookieSecure ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function csrfProtection(config) {
  return (request, _response, next) => {
    if (SAFE_METHODS.has(request.method)) return next();
    const origin = request.get("origin");
    if (!origin || !config.clientOrigins.includes(origin)) {
      return next(new ApiError(403, "ORIGIN_REJECTED", "This request origin is not allowed."));
    }
    const cookie = request.cookies?.[CSRF_COOKIE];
    const header = request.get("x-csrf-token");
    if (!cookie || !header) {
      return next(new ApiError(403, "CSRF_TOKEN_REQUIRED", "Reload the page and try again."));
    }
    const cookieBytes = Buffer.from(cookie);
    const headerBytes = Buffer.from(header);
    if (cookieBytes.length !== headerBytes.length || !timingSafeEqual(cookieBytes, headerBytes)) {
      return next(new ApiError(403, "CSRF_TOKEN_INVALID", "Reload the page and try again."));
    }
    return next();
  };
}
