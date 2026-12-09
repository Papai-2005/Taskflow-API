import express from "express";
import helmet from "helmet";
import cors from "cors";
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto";

import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { isDatabaseConnected } from "./config/database.js";

import authRoutes from "./modules/auth/auth.routes.js";
import taskRoutes from "./modules/tasks/task.routes.js";

import { apiLimiter } from "./middlewares/rate-limit.middleware.js";
import AppError from "./utils/app-error.js";

import notFound from "./middlewares/not-found.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

const app = express();

// Reduce information exposed by Express
app.disable("x-powered-by");

// Configure trusted reverse proxy hops
app.set("trust proxy", env.TRUST_PROXY_HOPS);

// Security headers
app.use(helmet());

// Restrict cross-origin requests
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === env.CLIENT_ORIGIN) {
        return callback(null, true);
      }

      return callback(new AppError("Origin not allowed by CORS policy", 403));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    optionsSuccessStatus: 204,
  }),
);

// HTTP request logging and request correlation
app.use(
  pinoHttp({
    logger,

    genReqId: (req, res) => {
      const requestId = randomUUID();

      res.setHeader("X-Request-Id", requestId);

      return requestId;
    },

    customLogLevel: (req, res, error) => {
      if (error || res.statusCode >= 500) {
        return "error";
      }

      if (res.statusCode >= 400) {
        return "warn";
      }

      return "info";
    },

    customProps: (req) => ({
      requestId: req.id,
    }),
  }),
);

// Liveness: confirms that the Node.js process is responding
app.get("/api/v1/health/live", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "TaskFlow API is alive",
  });
});

// Readiness: confirms that the API can use MongoDB
app.get("/api/v1/health/ready", (req, res) => {
  const databaseConnected = isDatabaseConnected();

  return res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "TaskFlow API is ready"
      : "TaskFlow API is not ready",
    data: {
      database: databaseConnected ? "connected" : "disconnected",
    },
  });
});

// Backward-compatible health endpoint
app.get("/api/v1/health", (req, res) => {
  const databaseConnected = isDatabaseConnected();

  return res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "TaskFlow API is running"
      : "TaskFlow API database is unavailable",
    data: {
      database: databaseConnected ? "connected" : "disconnected",
    },
  });
});

// General API rate limiting
app.use("/api/v1", apiLimiter);

// Request body size protection
app.use(
  express.json({
    limit: "10kb",
    strict: true,
  }),
);

// API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/tasks", taskRoutes);

// Unknown routes
app.use(notFound);

// Centralized error handler must remain last
app.use(errorHandler);

export default app;
