import mongoose from "mongoose";
import AppError from "../utils/app-error.js";
import { logger } from "../config/logger.js";
import { env } from "../config/env.js";

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let error = err;

  // MongoDB duplicate-key error
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];

    error = new AppError(
      field === "email"
        ? "An account with this email already exists"
        : "A record with this value already exists",
      409,
    );
  }

  // Mongoose document validation error
  else if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));

    error = new AppError("Database validation failed", 400, details);
  }

  // Mongoose invalid ObjectId or casting error
  else if (error instanceof mongoose.Error.CastError) {
    error = new AppError("Invalid resource identifier", 400);
  }

  // Malformed JSON request body
  else if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    "body" in error
  ) {
    error = new AppError("Invalid JSON request body", 400);
  }

  // Request body exceeds configured size limit
  else if (error.type === "entity.too.large") {
    error = new AppError("Request body is too large", 413);
  }

  const statusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
      ? error.statusCode
      : 500;

  const isOperational = error.isOperational === true;

  const message =
    statusCode === 500 && env.NODE_ENV === "production"
      ? "Internal server error"
      : error.message || "Internal server error";

  if (statusCode >= 500) {
    logger.error(
      {
        err,
        method: req.method,
        path: req.originalUrl,
      },
      "Internal server error",
    );
  } else {
    logger.warn(
      {
        statusCode,
        method: req.method,
        path: req.originalUrl,
        message,
      },
      "Request failed",
    );
  }

  const response = {
    success: false,
    message,
  };

  if (error.details && (isOperational || statusCode < 500)) {
    response.errors = error.details;
  }

  if (env.NODE_ENV !== "production" && statusCode === 500) {
    response.stack = error.stack;
  }

  return res.status(statusCode).json(response);
};

export default errorHandler;
