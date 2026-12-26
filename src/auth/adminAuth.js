export const ADMIN_ID = "PARAS-ADMIN-001";

const SESSION_KEY = "paras-admin-session-v1";
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const PASSWORD_SALT_BASE64 = "L0TCPCzxURUeXs5RvqQSMQ==";
const PASSWORD_HASH_BASE64 = "YneH7U0LhoWcimQTrer8BLPn74vjZXKmWRkOYduHcAs=";
const PBKDF2_ITERATIONS = 310000;

function decodeBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

function encodeBase64(value) {
  return btoa(String.fromCharCode(...new Uint8Array(value)));
}

export async function verifyAdminCredentials(adminId, password) {
  if (String(adminId || "").trim().toUpperCase() !== ADMIN_ID || !password || !globalThis.crypto?.subtle) {
    return false;
  }

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const derived = await crypto.subtle.deriveBits({
      name: "PBKDF2",
      salt: decodeBase64(PASSWORD_SALT_BASE64),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    }, key, 256);
    const actual = decodeBase64(encodeBase64(derived));
    const expected = decodeBase64(PASSWORD_HASH_BASE64);
    if (actual.length !== expected.length) return false;
    let mismatch = 0;
    for (let index = 0; index < actual.length; index += 1) mismatch |= actual[index] ^ expected[index];
    return mismatch === 0;
  } catch {
    return false;
  }
}

export function createAdminSession() {
  try {
    sessionStorage.setItem(SESSION_KEY, String(Date.now() + SESSION_DURATION_MS));
  } catch {
    return false;
  }
  return true;
}

export function hasAdminSession() {
  try {
    const expiresAt = Number(sessionStorage.getItem(SESSION_KEY));
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      sessionStorage.removeItem(SESSION_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearAdminSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // The next route render will still return to the sign-in screen.
  }
}
