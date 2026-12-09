import request from "supertest";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const databaseConnectedMock = jest.fn();
let pinoOptions;

jest.unstable_mockModule("../config/database.js", () => ({
  isDatabaseConnected: databaseConnectedMock,
}));

jest.unstable_mockModule("pino-http", () => ({
  default: (options) => {
    pinoOptions = options;

    return (req, res, next) => next();
  },
}));

const { default: app } = await import("../app.js");

describe("Express Application Configuration", () => {
  beforeEach(() => {
    databaseConnectedMock.mockReset();
  });

  describe("Backward-compatible health endpoint", () => {
    test("should return 200 when the database is connected", async () => {
      databaseConnectedMock.mockReturnValue(true);

      const response = await request(app).get("/api/v1/health");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: "TaskFlow API is running",
        data: {
          database: "connected",
        },
      });
    });

    test("should return 503 when the database is disconnected", async () => {
      databaseConnectedMock.mockReturnValue(false);

      const response = await request(app).get("/api/v1/health");

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        success: false,
        message: "TaskFlow API database is unavailable",
        data: {
          database: "disconnected",
        },
      });
    });
  });

  describe("HTTP request logging", () => {
    test("should return error log level when an error occurs", () => {
      const result = pinoOptions.customLogLevel(
        {},
        { statusCode: 200 },
        new Error("Test error"),
      );

      expect(result).toBe("error");
    });

    test("should return error log level for server errors", () => {
      const result = pinoOptions.customLogLevel({}, { statusCode: 500 }, null);

      expect(result).toBe("error");
    });

    test("should return warning log level for client errors", () => {
      const result = pinoOptions.customLogLevel({}, { statusCode: 400 }, null);

      expect(result).toBe("warn");
    });

    test("should return info log level for successful responses", () => {
      const result = pinoOptions.customLogLevel({}, { statusCode: 200 }, null);

      expect(result).toBe("info");
    });
  });
});
