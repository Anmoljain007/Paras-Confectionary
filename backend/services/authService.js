import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { RefreshSession, Role, User } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { durationMilliseconds } from "../utils/duration.js";
import { normalizeIndianPhone } from "../utils/phone.js";
import {
  clearAuthCookies,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  REFRESH_COOKIE,
} from "../middleware/auth.js";
import { createCsrfToken } from "../middleware/csrf.js";
import { getConfig } from "../config/env.js";

const BCRYPT_ROUNDS = 12;

function userDto(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email || "",
    phone: user.phone || "",
    role: user.role?.slug || "customer",
    adminId: user.adminId || undefined,
  };
}

async function createSession(user, response, config = getConfig(), csrfToken) {
  const tokenId = randomUUID();
  const expiresAt = new Date(Date.now() + durationMilliseconds(config.REFRESH_TOKEN_TTL));
  await RefreshSession.create({ user: user._id, tokenId, expiresAt });
  const accessToken = signAccessToken(user, config);
  const refreshToken = signRefreshToken(user, tokenId, config);
  setAuthCookies(response, accessToken, refreshToken, csrfToken || createCsrfToken(), config);
}

export async function registerCustomer(input, response, config = getConfig(), csrfToken) {
  const role = await Role.findOne({ slug: "customer" });
  if (!role) throw new ApiError(503, "AUTH_NOT_INITIALIZED", "Customer registration is temporarily unavailable.");
  const phone = normalizeIndianPhone(input.phone);
  if (!phone) throw new ApiError(400, "INVALID_PHONE", "Enter a valid Indian mobile number.");
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({
    name: input.name,
    email: input.email,
    phone,
    passwordHash,
    role: role._id,
  });
  user.role = role;
  await createSession(user, response, config, csrfToken);
  return userDto(user);
}

export async function login(input, response, config = getConfig(), csrfToken) {
  const identifier = input.identifier.trim();
  const normalizedEmail = identifier.toLowerCase();
  const user = await User.findOne({
    $or: [
      { adminId: identifier.toUpperCase() },
      { email: normalizedEmail },
      { phone: normalizeIndianPhone(identifier) || "__invalid_phone__" },
    ],
  }).select("+passwordHash").populate("role");
  const validPassword = user && await bcrypt.compare(input.password, user.passwordHash);
  if (!user || !user.isActive || !validPassword) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "The supplied sign-in details are incorrect.");
  }
  await createSession(user, response, config, csrfToken);
  return userDto(user);
}

export async function refreshSession(request, response, config = getConfig()) {
  const token = request.cookies?.[REFRESH_COOKIE];
  if (!token) throw new ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue.");
  let claims;
  try {
    claims = verifyRefreshToken(token, config);
  } catch {
    clearAuthCookies(response, config);
    throw new ApiError(401, "INVALID_SESSION", "Your session is invalid or expired.");
  }
  const existing = await RefreshSession.findOneAndUpdate(
    { tokenId: claims.jti, user: claims.sub, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { revokedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!existing) {
    clearAuthCookies(response, config);
    throw new ApiError(401, "INVALID_SESSION", "Your session has expired. Sign in again.");
  }
  const user = await User.findById(claims.sub).populate("role");
  if (!user?.isActive) {
    clearAuthCookies(response, config);
    throw new ApiError(401, "INVALID_SESSION", "Your account is unavailable.");
  }
  await createSession(user, response, config, request.cookies?.["paras_csrf"]);
  return userDto(user);
}

export async function logout(request, response, config = getConfig()) {
  const token = request.cookies?.[REFRESH_COOKIE];
  if (token) {
    let claims;
    try {
      claims = verifyRefreshToken(token, config);
    } catch {
      clearAuthCookies(response, config);
      return;
    }
    await RefreshSession.updateOne({ tokenId: claims.jti, user: claims.sub, revokedAt: null }, { $set: { revokedAt: new Date() } });
  }
  clearAuthCookies(response, config);
}

export async function changePassword(user, input, response, config = getConfig()) {
  const current = await User.findById(user._id).select("+passwordHash");
  if (!current || !(await bcrypt.compare(input.currentPassword, current.passwordHash))) {
    throw new ApiError(400, "CURRENT_PASSWORD_INVALID", "The current password is incorrect.");
  }
  if (input.currentPassword === input.newPassword) {
    throw new ApiError(400, "PASSWORD_UNCHANGED", "Choose a new password that differs from the current password.");
  }
  current.passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  current.passwordChangedAt = new Date();
  await current.save();
  await RefreshSession.updateMany({ user: current._id, revokedAt: null }, { $set: { revokedAt: new Date() } });
  clearAuthCookies(response, config);
}

export function toUserDto(user) {
  return userDto(user);
}
