import { getConfig } from "../config/env.js";
import { NotificationLog, Order } from "../models/index.js";

const MAX_ATTEMPTS = 5;

export async function processNotificationQueue(config = getConfig(), now = new Date()) {
  if (!config.whatsappEnabled) return { processed: 0, configured: false };
  await NotificationLog.updateMany(
    { status: "PROCESSING", updatedAt: { $lt: new Date(now.getTime() - 5 * 60_000) } },
    { $set: { status: "PENDING" } },
  );
  let processed = 0;
  for (let index = 0; index < 10; index += 1) {
    const notification = await NotificationLog.findOneAndUpdate(
      {
        status: { $in: ["PENDING", "RETRY"] },
        $or: [{ nextAttemptAt: { $exists: false } }, { nextAttemptAt: null }, { nextAttemptAt: { $lte: now } }],
      },
      { $set: { status: "PROCESSING" } },
      { returnDocument: "after", sort: { createdAt: 1 } },
    );
    if (!notification) break;
    processed += 1;
    await deliverNotification(notification, config);
  }
  return { processed, configured: true };
}

async function deliverNotification(notification, config) {
  const order = await Order.findById(notification.order).select("orderNumber customer total");
  if (!order) {
    await notification.updateOne({ $set: { status: "FAILED", lastErrorCode: "ORDER_NOT_FOUND" } });
    return;
  }
  if (!order.customer.whatsappOptIn) {
    await notification.updateOne({ $set: { status: "SKIPPED_NO_CONSENT", lastErrorCode: "NO_CUSTOMER_CONSENT" } });
    return;
  }
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: order.customer.phone.replace(/^\+/, ""),
    type: "template",
    template: {
      name: config.WHATSAPP_ORDER_TEMPLATE_NAME,
      language: { code: config.WHATSAPP_TEMPLATE_LANGUAGE },
      components: [{
        type: "body",
        parameters: [
          { type: "text", text: order.customer.name },
          { type: "text", text: order.orderNumber },
          { type: "text", text: `₹${order.total}` },
        ],
      }],
    },
  };
  try {
    const response = await fetch(
      `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      },
    );
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      await markFailure(notification, `HTTP_${response.status}`);
      return;
    }
    await notification.updateOne({
      $set: {
        status: "SENT",
        attempts: notification.attempts + 1,
        providerMessageId: result.messages?.[0]?.id || "",
        deliveredAt: new Date(),
        lastErrorCode: "",
      },
      $unset: { nextAttemptAt: 1 },
    });
  } catch (error) {
    await markFailure(notification, error?.name === "TimeoutError" ? "PROVIDER_TIMEOUT" : "PROVIDER_UNAVAILABLE");
  }
}

async function markFailure(notification, code) {
  const attempts = notification.attempts + 1;
  const terminal = attempts >= MAX_ATTEMPTS;
  await notification.updateOne({
    $set: {
      status: terminal ? "FAILED" : "RETRY",
      attempts,
      lastErrorCode: code,
      ...(!terminal ? { nextAttemptAt: new Date(Date.now() + Math.min(60, 2 ** attempts) * 60_000) } : {}),
    },
    ...(terminal ? { $unset: { nextAttemptAt: 1 } } : {}),
  });
}
