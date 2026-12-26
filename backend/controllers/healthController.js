import mongoose from "mongoose";

export function getHealth(_request, response) {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    data: {
      status: connected ? "ok" : "unavailable",
      database: connected ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    },
  });
}
