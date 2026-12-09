import app from "./app.js";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

import { connectDatabase, disconnectDatabase } from "./config/database.js";

let server;
let isShuttingDown = false;

const startServer = async () => {
  // Connect to MongoDB before accepting API requests
  await connectDatabase();

  // Start the HTTP server
  const httpServer = app.listen(env.PORT);

  try {
    await new Promise((resolve, reject) => {
      httpServer.once("listening", resolve);
      httpServer.once("error", reject);
    });
  } catch (error) {
    httpServer.close();
    throw error;
  }

  logger.info(
    {
      port: env.PORT,
      environment: env.NODE_ENV,
    },
    "TaskFlow server started successfully",
  );

  return httpServer;
};

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info({ signal }, "Graceful shutdown initiated");

  // Force shutdown if active connections do not close in time
  const forceShutdownTimer = setTimeout(() => {
    logger.fatal("Graceful shutdown timed out; forcing process exit");

    server?.closeAllConnections();

    process.exit(1);
  }, 10000);

  forceShutdownTimer.unref();

  try {
    if (server) {
      await new Promise((resolve) => {
        server.close(resolve);
      });
    }

    await disconnectDatabase();

    clearTimeout(forceShutdownTimer);

    logger.info("TaskFlow server shut down successfully");

    process.exit(0);
  } catch (error) {
    clearTimeout(forceShutdownTimer);

    logger.fatal({ err: error }, "Error during graceful shutdown");

    process.exit(1);
  }
};

// Handle operating-system shutdown signals
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

// Start the application
try {
  server = await startServer();
} catch (error) {
  logger.fatal({ err: error }, "TaskFlow server startup failed");

  try {
    await disconnectDatabase();
  } catch (disconnectError) {
    logger.error(
      { err: disconnectError },
      "Database cleanup failed after startup error",
    );
  }

  process.exit(1);
}
