import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import { issueGuestSession, readGuestSession } from "../middleware/auth.js";
import { listOrders, findOrder, placeOrder, transitionOrder } from "../services/orderService.js";
import { createRazorpayOrder, verifyRazorpayPayment } from "../services/paymentService.js";
import { razorpayVerificationSchema } from "../validators/paymentValidators.js";

function getAccess(request) {
  return {
    user: request.auth?.user || null,
    guestSessionId: readGuestSession(request),
    isAdmin: request.auth?.role === "admin",
  };
}

export const createOrder = asyncHandler(async (request, response) => {
  let guestSessionId = readGuestSession(request);
  if (!request.auth && !guestSessionId) guestSessionId = issueGuestSession(response);
  const result = await placeOrder(request.body, {
    user: request.auth?.user || null,
    guestSessionId,
    idempotencyKey: request.get("Idempotency-Key"),
  });
  sendData(response, { order: result.order, replayed: result.replayed }, result.status);
});

export const getMyOrders = asyncHandler(async (request, response) => {
  const access = getAccess(request);
  const orders = await listOrders(access);
  sendData(response, { orders });
});

export const getSingleOrder = asyncHandler(async (request, response) => {
  const order = await findOrder(request.params.id, getAccess(request));
  sendData(response, { order });
});

export const getAllOrders = asyncHandler(async (request, response) => {
  const orders = await listOrders({ ...getAccess(request), isAdmin: true, limit: request.query.limit });
  sendData(response, { orders });
});

export const cancelOrder = asyncHandler(async (request, response) => {
  const order = await transitionOrder(request.params.id, "CANCELLED", {
    ...getAccess(request),
    actor: request.auth?.user?._id,
    note: "Cancellation requested.",
  });
  sendData(response, { order });
});

export const updateOrderStatus = asyncHandler(async (request, response) => {
  const order = await transitionOrder(request.params.id, request.body.status, {
    ...getAccess(request),
    actor: request.auth.user._id,
    note: request.body.note,
  });
  sendData(response, { order });
});

export const startOrderPayment = asyncHandler(async (request, response) => {
  const payment = await createRazorpayOrder(request.params.id, getAccess(request));
  sendData(response, { payment });
});

export const verifyOrderPayment = asyncHandler(async (request, response) => {
  const parsed = razorpayVerificationSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "VALIDATION_ERROR", "Payment verification data is invalid.");
  const result = await verifyRazorpayPayment(request.params.id, parsed.data, getAccess(request));
  sendData(response, result);
});
