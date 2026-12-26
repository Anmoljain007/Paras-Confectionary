import { asyncHandler } from "../utils/asyncHandler.js";
import { sendData } from "../utils/response.js";
import { processRazorpayWebhook } from "../services/paymentService.js";

export const receiveRazorpayWebhook = asyncHandler(async (request, response) => {
  const result = await processRazorpayWebhook(
    request.body,
    request.get("x-razorpay-signature"),
    request.app.locals.config,
  );
  sendData(response, result);
});
