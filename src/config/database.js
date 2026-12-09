import mongoose from "mongoose";

import { env } from "./env.js";
import { logger } from "./logger.js";

const connection = mongoose.connection;

let monitoringInitialized = false;

const initializeConnectionMonitoring = () => {
  if (monitoringInitialized) {
    return;
  }

  monitoringInitialized = true;

  connection.on("connected", () => {
    logger.info("MongoDB connection established");
  });

  connection.on("disconnected", () => {
    logger.warn("MongoDB connection lost");
  });

  connection.on("reconnected", () => {
    logger.info("MongoDB connection restored");
  });

  connection.on("error", (error) => {
    logger.error({ err: error }, "MongoDB connection error");
  });
};

export const isDatabaseConnected = () => {
  return connection.readyState === 1;
};

export const connectDatabase = async () => {
  initializeConnectionMonitoring();

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });

    logger.info(
      {
        host: connection.host,
        database: connection.name,
      },
      "MongoDB connected successfully",
    );

    return connection;
  } catch (error) {
    logger.fatal({ err: error }, "MongoDB initial connection failed");

    throw error;
  }
};

export const disconnectDatabase = async () => {
  if (connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();

  logger.info("MongoDB disconnected successfully");
};
