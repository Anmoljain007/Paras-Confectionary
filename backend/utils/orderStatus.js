export const ORDER_TRANSITIONS = Object.freeze({
  RECEIVED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
});

export function canTransitionOrderStatus(current, next) {
  return ORDER_TRANSITIONS[current]?.includes(next) ?? false;
}

export function displayOrderStatus(status) {
  return ({
    RECEIVED: "Received",
    CONFIRMED: "Confirmed",
    PREPARING: "Preparing",
    READY: "Ready",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
  })[status] || status;
}
