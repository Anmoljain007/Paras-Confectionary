import { randomBytes } from "node:crypto";
import { getConfig } from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import { CSRF_COOKIE, csrfCookieOptions } from "../middleware/csrf.js";
import { clearAuthCookies } from "../middleware/auth.js";
import { RefreshSession } from "../models/index.js";
import { changePassword, login, logout, refreshSession, registerCustomer, toUserDto } from "../services/authService.js";

export const getCsrfToken = (request, response) => {
  const config = getConfig();
  const existing = request.cookies?.[CSRF_COOKIE];
  const token = existing && /^[A-Za-z0-9_-]{32,}$/.test(existing) ? existing : randomBytes(32).toString("base64url");
  response.cookie(CSRF_COOKIE, token, csrfCookieOptions(config));
  sendData(response, { csrfToken: token });
};

export const register = asyncHandler(async (request, response) => {
  const user = await registerCustomer(request.body, response, getConfig(), request.cookies?.[CSRF_COOKIE]);
  sendData(response, { user }, 201);
});

export const signIn = asyncHandler(async (request, response) => {
  const user = await login(request.body, response, getConfig(), request.cookies?.[CSRF_COOKIE]);
  sendData(response, { user });
});

export const refresh = asyncHandler(async (request, response) => {
  const user = await refreshSession(request, response);
  sendData(response, { user });
});

export const signOut = asyncHandler(async (request, response) => {
  await logout(request, response);
  sendData(response, { signedOut: true });
});

export const currentUser = (request, response) => {
  sendData(response, { user: request.auth ? toUserDto(request.auth.user) : null });
};

export const updatePassword = asyncHandler(async (request, response) => {
  await changePassword(request.auth.user, request.body, response);
  sendData(response, { passwordChanged: true });
});

export const signOutAll = asyncHandler(async (request, response) => {
  await RefreshSession.updateMany(
    { user: request.auth.user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  clearAuthCookies(response);
  sendData(response, { signedOut: true });
});
