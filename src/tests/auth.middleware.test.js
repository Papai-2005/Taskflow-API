import jwt from "jsonwebtoken";

import { describe, expect, jest, test } from "@jest/globals";

import { env } from "../config/env.js";
import authMiddleware from "../middlewares/auth.middleware.js";

const createRequest = (authorization) => ({
  get: jest.fn().mockReturnValue(authorization),
});

const executeMiddleware = (authorization) => {
  const req = createRequest(authorization);
  const res = {};
  const next = jest.fn();

  authMiddleware(req, res, next);

  return { req, res, next };
};

describe("Authentication Middleware", () => {
  test("should reject malformed authorization headers", () => {
    const { next } = executeMiddleware("Basic invalid-token");

    expect(next).toHaveBeenCalledTimes(1);

    const error = next.mock.calls[0][0];

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid authorization header");
  });

  test("should reject JWTs with a non-object payload", () => {
    const token = jwt.sign("invalid-payload", env.JWT_SECRET, {
      algorithm: "HS256",
    });

    const { next } = executeMiddleware(`Bearer ${token}`);

    expect(next).toHaveBeenCalledTimes(1);

    const error = next.mock.calls[0][0];

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid or expired authentication token");
  });

  test("should reject JWTs without a subject", () => {
    const token = jwt.sign({ role: "user" }, env.JWT_SECRET, {
      algorithm: "HS256",
    });

    const { next } = executeMiddleware(`Bearer ${token}`);

    expect(next).toHaveBeenCalledTimes(1);

    const error = next.mock.calls[0][0];

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid or expired authentication token");
  });

  test("should reject JWTs with an invalid user identifier", () => {
    const token = jwt.sign({ sub: "invalid-user-id" }, env.JWT_SECRET, {
      algorithm: "HS256",
    });

    const { next } = executeMiddleware(`Bearer ${token}`);

    expect(next).toHaveBeenCalledTimes(1);

    const error = next.mock.calls[0][0];

    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Invalid or expired authentication token");
  });
});
