import mongoose from "mongoose";

import { describe, expect, jest, test } from "@jest/globals";

import errorHandler from "../middlewares/error.middleware.js";
import AppError from "../utils/app-error.js";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const createMockResponse = (headersSent = false) => {
  const res = {
    headersSent,
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(payload) {
      this.body = payload;
      return this;
    },
  };

  return res;
};

const executeErrorHandler = (error, options = {}) => {
  const req = {
    method: "GET",
    originalUrl: "/api/v1/test",
  };

  const res = createMockResponse(options.headersSent);
  const next = jest.fn();

  errorHandler(error, req, res, next);

  return { req, res, next };
};

// --------------------------------------------------
// ERROR MIDDLEWARE TESTS
// --------------------------------------------------

describe("Error Middleware", () => {
  test("should forward errors when response headers are already sent", () => {
    const error = new Error("Response already started");

    const { res, next } = executeErrorHandler(error, {
      headersSent: true,
    });

    expect(next).toHaveBeenCalledWith(error);
    expect(res.statusCode).toBeNull();
    expect(res.body).toBeNull();
  });

  // ------------------------------------------------
  // MONGODB DUPLICATE KEY ERRORS
  // ------------------------------------------------

  test("should handle duplicate email errors", () => {
    const error = {
      code: 11000,
      keyPattern: {
        email: 1,
      },
    };

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: "An account with this email already exists",
    });
  });

  test("should handle other duplicate key errors", () => {
    const error = {
      code: 11000,
      keyPattern: {
        username: 1,
      },
    };

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe("A record with this value already exists");
  });

  test("should handle duplicate errors without keyPattern", () => {
    const error = {
      code: 11000,
    };

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe("A record with this value already exists");
  });

  // ------------------------------------------------
  // MONGOOSE VALIDATION ERRORS
  // ------------------------------------------------

  test("should format Mongoose validation errors", () => {
    const error = new mongoose.Error.ValidationError();

    error.errors.name = {
      path: "name",
      message: "Name is required",
    };

    error.errors.email = {
      path: "email",
      message: "Invalid email address",
    };

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Database validation failed");

    expect(res.body.errors).toEqual([
      {
        field: "name",
        message: "Name is required",
      },
      {
        field: "email",
        message: "Invalid email address",
      },
    ]);
  });

  // ------------------------------------------------
  // MONGOOSE CAST ERRORS
  // ------------------------------------------------

  test("should handle Mongoose casting errors", () => {
    const error = new mongoose.Error.CastError("ObjectId", "invalid-id", "_id");

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid resource identifier");
  });

  // ------------------------------------------------
  // HTTP STATUS HANDLING
  // ------------------------------------------------

  test("should use HTTP 500 for invalid status codes", () => {
    const error = new AppError("Invalid status", 200);

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
  });

  test("should use HTTP 500 when status code is missing", () => {
    const error = new Error("Unexpected failure");

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
  });

  // ------------------------------------------------
  // ERROR MESSAGE HANDLING
  // ------------------------------------------------

  test("should use fallback message when error message is empty", () => {
    const error = new AppError("", 400);

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Internal server error");
  });

  test("should include operational error details", () => {
    const error = new AppError("Request validation failed", 400, [
      {
        field: "title",
        message: "Title is required",
      },
    ]);

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(400);

    expect(res.body.errors).toEqual([
      {
        field: "title",
        message: "Title is required",
      },
    ]);
  });

  test("should include details on a non-operational client error", () => {
    const error = new Error("Client error");

    error.statusCode = 400;
    error.details = [
      {
        field: "email",
        message: "Invalid email",
      },
    ];

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toEqual(error.details);
  });

  test("should not expose details for non-operational server errors", () => {
    const error = new Error("Internal failure");

    error.statusCode = 500;
    error.details = [
      {
        field: "internal",
        message: "Sensitive internal detail",
      },
    ];

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(500);
    expect(res.body.errors).toBeUndefined();
  });

  // ------------------------------------------------
  // DEVELOPMENT ERROR RESPONSES
  // ------------------------------------------------

  test("should include stack trace for development server errors", () => {
    const error = new Error("Development test error");

    const { res } = executeErrorHandler(error);

    expect(res.statusCode).toBe(500);
    expect(res.body.stack).toBe(error.stack);
  });
});
