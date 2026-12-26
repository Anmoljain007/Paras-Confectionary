const API_BASE = String(import.meta.env.VITE_API_BASE_URL || "/api/v1").replace(/\/+$/, "");
const CSRF_COOKIE = "paras_csrf";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const AUTH_PATHS_WITHOUT_REFRESH = ["/auth/csrf", "/auth/login", "/auth/register", "/auth/refresh"];

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR", details, requestId } = {}) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

let refreshInProgress;
let csrfTokenMemory = "";

function readCsrfCookie() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith(`${CSRF_COOKIE}=`));
  return cookie ? decodeURIComponent(cookie.slice(CSRF_COOKIE.length + 1)) : "";
}

async function parseResponse(response) {
  if (response.status === 204) return {};
  try {
    return await response.json();
  } catch {
    const unavailable = response.status >= 500;
    throw new ApiClientError(unavailable
      ? "The store service is temporarily unavailable. Please try again shortly."
      : "The server returned an unreadable response.", {
      status: response.status,
      code: unavailable ? "SERVICE_UNAVAILABLE" : "INVALID_SERVER_RESPONSE",
      requestId: response.headers.get("X-Request-Id") || undefined,
    });
  }
}

async function ensureCsrfCookie() {
  if (readCsrfCookie() || csrfTokenMemory) return;
  const result = await request("/auth/csrf", { method: "GET" }, { allowRefresh: false });
  csrfTokenMemory = result.csrfToken || "";
  if (!csrfTokenMemory) throw new ApiClientError("The security token could not be initialized. Reload the page and try again.", { code: "CSRF_TOKEN_MISSING" });
}

async function refreshSession() {
  if (!refreshInProgress) {
    refreshInProgress = (async () => {
      try {
        await ensureCsrfCookie();
        await request("/auth/refresh", { method: "POST", body: {} }, { allowRefresh: false });
        return true;
      } catch {
        return false;
      } finally {
        refreshInProgress = undefined;
      }
    })();
  }
  return refreshInProgress;
}

async function request(path, options = {}, { allowRefresh = true } = {}) {
  const method = String(options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;
  if (MUTATING_METHODS.has(method)) {
    await ensureCsrfCookie();
    headers.set("X-CSRF-Token", readCsrfCookie() || csrfTokenMemory);
  }
  if (options.body !== undefined && !isFormData) headers.set("Content-Type", "application/json");
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
      body: options.body === undefined ? undefined : isFormData ? options.body : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiClientError("The store service could not be reached. Check your connection and try again.", { code: "SERVICE_UNAVAILABLE" });
  }
  const payload = await parseResponse(response);
  if (response.status === 401 && allowRefresh && !AUTH_PATHS_WITHOUT_REFRESH.some((item) => path.startsWith(item))) {
    if (await refreshSession()) return request(path, options, { allowRefresh: false });
  }
  if (!response.ok) {
    throw new ApiClientError(payload.error?.message || "The request could not be completed.", {
      status: response.status,
      code: payload.error?.code || "REQUEST_FAILED",
      details: payload.error?.details,
      requestId: payload.error?.requestId || response.headers.get("X-Request-Id") || undefined,
    });
  }
  return payload.data ?? payload;
}

const queryString = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : "";
};

export const api = Object.freeze({
  request,
  auth: {
    csrf: () => request("/auth/csrf"),
    me: () => request("/auth/me"),
    login: (credentials) => request("/auth/login", { method: "POST", body: credentials }),
    register: (details) => request("/auth/register", { method: "POST", body: details }),
    logout: () => request("/auth/logout", { method: "POST", body: {} }),
    updateProfile: (profile) => request("/auth/profile", { method: "PATCH", body: profile }),
    addresses: () => request("/auth/addresses"),
    createAddress: (address) => request("/auth/addresses", { method: "POST", body: address }),
    updateAddress: (id, address) => request(`/auth/addresses/${encodeURIComponent(id)}`, { method: "PATCH", body: address }),
    deleteAddress: (id) => request(`/auth/addresses/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  catalog: {
    categories: () => request("/categories"),
    products: (filters) => request(`/products${queryString(filters)}`),
    product: (id) => request(`/products/${encodeURIComponent(id)}`),
  },
  orders: {
    mine: () => request("/orders/mine"),
    all: () => request("/orders"),
    get: (id) => request(`/orders/${encodeURIComponent(id)}`),
    create: (body, idempotencyKey) => request("/orders", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body,
    }),
    cancel: (id) => request(`/orders/${encodeURIComponent(id)}/cancel`, { method: "POST", body: {} }),
    setStatus: (id, status, note = "") => request(`/orders/${encodeURIComponent(id)}/status`, { method: "PATCH", body: { status, note } }),
    startPayment: (id) => request(`/orders/${encodeURIComponent(id)}/payment`, { method: "POST", body: {} }),
    verifyPayment: (id, payload) => request(`/orders/${encodeURIComponent(id)}/payment/verify`, { method: "POST", body: payload }),
  },
  reservations: {
    mine: () => request("/reservations"),
    availability: (params) => request(`/reservations/availability${queryString(params)}`),
    create: (body) => request("/reservations", { method: "POST", body }),
    cancel: (id) => request(`/reservations/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  admin: {
    categories: () => request("/admin/categories"),
    products: () => request("/admin/products"),
    inventory: () => request("/admin/inventory"),
    inventorySummary: () => request("/admin/inventory/summary"),
    createProduct: (body) => request("/products", { method: "POST", body }),
    updateProduct: (id, body) => request(`/products/${encodeURIComponent(id)}`, { method: "PATCH", body }),
    archiveProduct: (id) => request(`/products/${encodeURIComponent(id)}`, { method: "DELETE" }),
    restoreProduct: (id) => request(`/products/${encodeURIComponent(id)}/restore`, { method: "POST", body: {} }),
    setStock: (id, body) => request(`/products/${encodeURIComponent(id)}/stock`, { method: "PUT", body }),
    createCategory: (body) => request("/categories", { method: "POST", body }),
    updateCategory: (id, body) => request(`/categories/${encodeURIComponent(id)}`, { method: "PATCH", body }),
    archiveCategory: (id) => request(`/categories/${encodeURIComponent(id)}`, { method: "DELETE" }),
    uploadImage: (file) => {
      const form = new FormData();
      form.set("image", file);
      return request("/uploads/products", { method: "POST", body: form });
    },
  },
});
