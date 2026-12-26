import { createServer } from "node:http";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { getConfig } from "./config/env.js";
import { createApp } from "./app.js";
import { processNotificationQueue } from "./services/notificationService.js";

const config = getConfig();

async function startServer() {
  await connectDatabase(config.MONGODB_URI);
  const server = createServer(createApp(config));
  server.listen(config.PORT, () => {
    console.info(`Paras API listening on port ${config.PORT}.`);
  });
  const notificationTimer = config.whatsappEnabled
    ? setInterval(() => {
      processNotificationQueue(config).catch((error) => {
        console.error(JSON.stringify({
          level: "error",
          message: "WhatsApp notification queue processing failed.",
          errorName: error?.name || "Error",
          errorCode: error?.code || "UNKNOWN",
        }));
      });
    }, 15_000)
    : null;
  notificationTimer?.unref();

  const shutdown = (signal) => {
    console.info(`Received ${signal}; closing the API server.`);
    if (notificationTimer) clearInterval(notificationTimer);
    server.close(async (error) => {
      if (error) {
        console.error("The API server did not close cleanly.");
        process.exitCode = 1;
      }
      await disconnectDatabase();
    });
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error(JSON.stringify({
    level: "error",
    message: "Backend startup failed.",
    errorName: error?.name || "Error",
    errorCode: error?.code || "UNKNOWN",
  }));
  process.exitCode = 1;
});
