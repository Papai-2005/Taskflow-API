import { describe, expect, jest, test } from "@jest/globals";

const rateLimitConfigs = [];

jest.unstable_mockModule("express-rate-limit", () => ({
  default: (options) => {
    rateLimitConfigs.push(options);

    return (req, res, next) => next();
  },
}));

const { apiLimiter, authLimiter } =
  await import("../middlewares/rate-limit.middleware.js");

const createMockResponse = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis(),
});

describe("Rate Limit Middleware", () => {
  test("should configure the general API rate limiter correctly", () => {
    expect(rateLimitConfigs[0]).toEqual(
      expect.objectContaining({
        windowMs: 15 * 60 * 1000,
        limit: 100,
        standardHeaders: true,
        legacyHeaders: false,
      }),
    );

    expect(apiLimiter).toBeInstanceOf(Function);
  });

  test("should configure the authentication rate limiter correctly", () => {
    expect(rateLimitConfigs[1]).toEqual(
      expect.objectContaining({
        windowMs: 15 * 60 * 1000,
        limit: 10,
        standardHeaders: true,
        legacyHeaders: false,
      }),
    );

    expect(authLimiter).toBeInstanceOf(Function);
  });

  test("should return 429 when the general API limit is exceeded", () => {
    const handler = rateLimitConfigs[0].handler;
    const req = {};
    const res = createMockResponse();

    handler(req, res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  });

  test("should return 429 when the authentication limit is exceeded", () => {
    const handler = rateLimitConfigs[1].handler;
    const req = {};
    const res = createMockResponse();

    handler(req, res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Too many authentication attempts. Please try again later.",
    });
  });
});
