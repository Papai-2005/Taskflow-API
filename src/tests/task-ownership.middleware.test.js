import { describe, expect, jest, test, beforeEach } from "@jest/globals";

const findOneMock = jest.fn();

jest.unstable_mockModule("../modules/tasks/task.model.js", () => ({
  default: {
    findOne: findOneMock,
  },
}));

const { default: taskOwnership } =
  await import("../middlewares/task-ownership.middleware.js");

describe("Task Ownership Middleware", () => {
  beforeEach(() => {
    findOneMock.mockReset();
  });

  test("should reject an invalid task identifier", async () => {
    const req = {
      params: { taskId: "invalid-id" },
      auth: { userId: "507f191e810c19729de860ea" },
    };

    const next = jest.fn();

    await taskOwnership(req, {}, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Invalid task identifier",
        statusCode: 400,
      }),
    );

    expect(findOneMock).not.toHaveBeenCalled();
  });

  test("should reject requests without an authenticated user", async () => {
    const req = {
      params: { taskId: "507f1f77bcf86cd799439011" },
    };
    const next = jest.fn();

    await taskOwnership(req, {}, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Authentication required",
        statusCode: 401,
      }),
    );

    expect(findOneMock).not.toHaveBeenCalled();
  });

  test("should reject requests when the task does not belong to the user or does not exist", async () => {
    findOneMock.mockResolvedValue(null);

    const req = {
      params: { taskId: "507f1f77bcf86cd799439011" },
      auth: { userId: "507f191e810c19729de860ea" },
    };
    const next = jest.fn();

    await taskOwnership(req, {}, next);

    expect(findOneMock).toHaveBeenCalledWith({
      _id: "507f1f77bcf86cd799439011",
      user: "507f191e810c19729de860ea",
    });

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Task not found",
        statusCode: 404,
      }),
    );
  });

  test("should attach the owned task to the request", async () => {
    const task = {
      _id: "507f1f77bcf86cd799439011",
      title: "Test task",
    };

    findOneMock.mockResolvedValue(task);

    const req = {
      params: { taskId: "507f1f77bcf86cd799439011" },
      auth: { userId: "507f191e810c19729de860ea" },
    };
    const next = jest.fn();

    await taskOwnership(req, {}, next);

    expect(req.task).toBe(task);
    expect(next).toHaveBeenCalledWith();
  });
});
