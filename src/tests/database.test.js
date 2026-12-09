import { EventEmitter } from "node:events";
import {
  afterEach,
  beforeAll,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const connection = Object.assign(new EventEmitter(), {
  readyState: 0,
  host: "localhost",
  name: "taskflow_test",
});

const mongooseMock = {
  connection,
  connect: jest.fn(),
  disconnect: jest.fn(),
};

const loggerMock = {
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  fatal: jest.fn(),
};

jest.unstable_mockModule("mongoose", () => ({
  default: mongooseMock,
}));

jest.unstable_mockModule("../config/logger.js", () => ({
  logger: loggerMock,
}));

const { connectDatabase, disconnectDatabase, isDatabaseConnected } =
  await import("../config/database.js");

describe("Database Configuration", () => {
  beforeAll(async () => {
    mongooseMock.connect.mockResolvedValue(connection);
    await connectDatabase();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("should connect to MongoDB successfully", async () => {
    const result = await connectDatabase();

    expect(mongooseMock.connect).toHaveBeenCalledTimes(1);
    expect(mongooseMock.connect).toHaveBeenCalledWith(expect.any(String), {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    expect(result).toBe(connection);
    expect(loggerMock.info).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "localhost",
        database: "taskflow_test",
      }),
      "MongoDB connected successfully",
    );
  });

  test("should initialize connection monitoring only once", async () => {
    const connectedListeners = connection.listenerCount("connected");
    const disconnectedListeners = connection.listenerCount("disconnected");
    const reconnectedListeners = connection.listenerCount("reconnected");
    const errorListeners = connection.listenerCount("error");

    await connectDatabase();

    expect(connection.listenerCount("connected")).toBe(connectedListeners);
    expect(connection.listenerCount("disconnected")).toBe(
      disconnectedListeners,
    );
    expect(connection.listenerCount("reconnected")).toBe(reconnectedListeners);
    expect(connection.listenerCount("error")).toBe(errorListeners);
  });

  test("should report when MongoDB connects", () => {
    connection.emit("connected");

    expect(loggerMock.info).toHaveBeenCalledWith(
      "MongoDB connection established",
    );
  });

  test("should report when MongoDB disconnects", () => {
    connection.emit("disconnected");

    expect(loggerMock.warn).toHaveBeenCalledWith("MongoDB connection lost");
  });

  test("should report when MongoDB reconnects", () => {
    connection.emit("reconnected");

    expect(loggerMock.info).toHaveBeenCalledWith("MongoDB connection restored");
  });

  test("should log MongoDB connection errors", () => {
    const error = new Error("Connection interrupted");

    connection.emit("error", error);

    expect(loggerMock.error).toHaveBeenCalledWith(
      { err: error },
      "MongoDB connection error",
    );
  });

  test("should log and rethrow initial connection failures", async () => {
    const error = new Error("MongoDB unavailable");
    mongooseMock.connect.mockRejectedValueOnce(error);

    await expect(connectDatabase()).rejects.toBe(error);

    expect(loggerMock.fatal).toHaveBeenCalledWith(
      { err: error },
      "MongoDB initial connection failed",
    );
  });

  test("should return true when the database is connected", () => {
    connection.readyState = 1;

    expect(isDatabaseConnected()).toBe(true);
  });

  test("should return false when the database is disconnected", () => {
    connection.readyState = 0;

    expect(isDatabaseConnected()).toBe(false);
  });

  test("should skip disconnect when the database is already disconnected", async () => {
    connection.readyState = 0;

    await disconnectDatabase();

    expect(mongooseMock.disconnect).not.toHaveBeenCalled();
    expect(loggerMock.info).not.toHaveBeenCalled();
  });

  test("should disconnect MongoDB successfully", async () => {
    connection.readyState = 1;
    mongooseMock.disconnect.mockResolvedValueOnce(undefined);

    await disconnectDatabase();

    expect(mongooseMock.disconnect).toHaveBeenCalledTimes(1);
    expect(loggerMock.info).toHaveBeenCalledWith(
      "MongoDB disconnected successfully",
    );
  });
});
