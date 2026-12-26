import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { User } from "../models/index.js";
import { getConfig } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";
import { durationMilliseconds } from "../utils/duration.js";
import { CSRF_COOKIE } from "./csrf.js";

export const ACCESS_COOKIE = "paras_access";
export const REFRESH_COOKIE = "paras_refresh";
export const GUEST_COOKIE = "paras_guest";

function verifyToken(token, secret, expectedType) {
  const claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
  if (claims.type !== expectedType) throw new ApiError(401, "INVALID_SESSION", "Your session is invalid or expired.");
  return claims;
}

export async function optionalAuth(request, _response, next) {
  try {
    const token = request.cookies?.[ACCESS_COOKIE];
    if (!token) return next();
    const config = getConfig();
    const claims = verifyToken(token, config.JWT_SECRET, "access");
    const user = await User.findById(claims.sub).populate("role").select("-passwordHash");
    if (user?.isActive) request.auth = { user, role: user.role?.slug };
    return next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError || error instanceof jwt.JsonWebTokenError) {
      return next(new ApiError(401, "INVALID_SESSION", "Your session is invalid or expired."));
    }
    return next(error);
  }
}

export async function requireAuth(request, response, next) {
  return optionalAuth(request, response, (error) => {
    if (error) return next(error);
    if (!request.auth) return next(new ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue."));
    return next();
  });
}

export function requireRole(...roles) {
  return (request, _response, next) => {
    if (!request.auth || !roles.includes(request.auth.role)) {
      next(new ApiError(403, "FORBIDDEN", "You are not allowed to perform this action."));
      return;
    }
    next();
  };
}

export function readGuestSession(request, config = getConfig()) {
  const token = request.cookies?.[GUEST_COOKIE];
  if (!token) return null;
  try {
    const claims = verifyToken(token, config.JWT_SECRET, "guest");
    return claims.sub;
  } catch {
    return null;
  }
}

export function issueGuestSession(response, config = getConfig()) {
  const sessionId = randomUUID();
  const token = jwt.sign({ sub: sessionId, type: "guest" }, config.JWT_SECRET, { expiresIn: "365d" });
  response.cookie(GUEST_COOKIE, token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSecure ? "none" : "lax",
    path: "/",
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });
  return sessionId;
}

export function signAccessToken(user, config = getConfig()) {
  return jwt.sign({ sub: String(user._id), type: "access" }, config.JWT_SECRET, {
    expiresIn: config.ACCESS_TOKEN_TTL,
    algorithm: "HS256",
  });
}

export function signRefreshToken(user, tokenId, config = getConfig()) {
  return jwt.sign({ sub: String(user._id), type: "refresh", jti: tokenId }, config.JWT_REFRESH_SECRET, {
    expiresIn: config.REFRESH_TOKEN_TTL,
    algorithm: "HS256",
  });
}

export function verifyRefreshToken(token, config = getConfig()) {
  return verifyToken(token, config.JWT_REFRESH_SECRET, "refresh");
}

export function setAuthCookies(response, accessToken, refreshToken, csrfToken, config = getConfig()) {
  const common = { secure: config.cookieSecure, sameSite: config.cookieSecure ? "none" : "lax", path: "/" };
  response.cookie(ACCESS_COOKIE, accessToken, { ...common, httpOnly: true, maxAge: durationMilliseconds(config.ACCESS_TOKEN_TTL) });
  response.cookie(REFRESH_COOKIE, refreshToken, { ...common, httpOnly: true, maxAge: durationMilliseconds(config.REFRESH_TOKEN_TTL) });
  response.cookie(CSRF_COOKIE, csrfToken, { ...common, httpOnly: false, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export function clearAuthCookies(response, config = getConfig()) {
  const common = { secure: config.cookieSecure, sameSite: config.cookieSecure ? "none" : "lax", path: "/" };
  response.clearCookie(ACCESS_COOKIE, { ...common, httpOnly: true });
  response.clearCookie(REFRESH_COOKIE, { ...common, httpOnly: true });
  response.clearCookie(CSRF_COOKIE, { ...common, httpOnly: false });
}
