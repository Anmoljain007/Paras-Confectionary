export const ORDER_STATUS_TRANSITIONS = Object.freeze({
  Received: Object.freeze(["Confirmed", "Cancelled"]),
  Confirmed: Object.freeze(["Preparing", "Cancelled"]),
  Preparing: Object.freeze(["Ready", "Cancelled"]),
  Ready: Object.freeze(["Completed", "Cancelled"]),
  Completed: Object.freeze([]),
  Cancelled: Object.freeze([]),
});

export function canTransitionOrderStatus(currentStatus, nextStatus) {
  return Boolean(ORDER_STATUS_TRANSITIONS[currentStatus]?.includes(nextStatus));
}

export function toMinutes(timeLabel) {
  if (typeof timeLabel !== "string") return null;
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hour += 12;
  return hour * 60 + Number(match[2]);
}

export function isPastVisitTime(dateLabel, timeLabel, now = new Date()) {
  if (!dateLabel || !timeLabel) return false;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (dateLabel < today) return true;
  if (dateLabel > today) return false;
  const selected = toMinutes(timeLabel);
  return selected !== null && selected <= now.getHours() * 60 + now.getMinutes();
}

export function hasTableConflict(orders = [], booking = {}, excludeOrderId = null) {
  if (!booking.tableNumber || !booking.visitDate || !booking.visitTime) return false;
  return orders.some((order) =>
    order.id !== excludeOrderId &&
    order.orderType === "dine-in" &&
    order.status !== "Cancelled" &&
    order.dineIn?.tableNumber === booking.tableNumber &&
    order.dineIn?.visitDate === booking.visitDate &&
    order.dineIn?.visitTime === booking.visitTime
  );
}
