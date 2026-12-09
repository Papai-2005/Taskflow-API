import { describe, expect, test } from "@jest/globals";
import { createTaskSchema } from "../modules/tasks/task.validation.js";

describe("Task Validation - Due Date", () => {
  test("should transform a valid ISO date string into a Date object", () => {
    const result = createTaskSchema.safeParse({
      title: "Complete backend assessment",
      dueDate: "2026-12-15T10:00:00.000Z",
    });

    expect(result.success).toBe(true);
    expect(result.data.dueDate).toBeInstanceOf(Date);
    expect(result.data.dueDate.toISOString()).toBe("2026-12-15T10:00:00.000Z");
  });

  test("should accept null as a due date", () => {
    const result = createTaskSchema.safeParse({
      title: "Complete backend assessment",
      dueDate: null,
    });

    expect(result.success).toBe(true);
    expect(result.data.dueDate).toBeNull();
  });
});
