import { z } from "zod";
import { TASK_STATUS_VALUES, TASK_PRIORITY_VALUES } from "./task.constants.js";

const dueDateSchema = z.union([
  z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  z.null(),
]);

const taskFields = {
  title: z
    .string()
    .trim()
    .min(3, "Task title must contain at least 3 characters")
    .max(100, "Task title cannot exceed 100 characters"),

  description: z
    .string()
    .trim()
    .max(1000, "Description cannot exceed 1000 characters"),

  status: z.enum(TASK_STATUS_VALUES),

  priority: z.enum(TASK_PRIORITY_VALUES),

  dueDate: dueDateSchema,
};

// Create task validation
export const createTaskSchema = z
  .object({
    title: taskFields.title,
    description: taskFields.description.optional(),
    status: taskFields.status.optional(),
    priority: taskFields.priority.optional(),
    dueDate: taskFields.dueDate.optional(),
  })
  .strict();

// Update task validation
export const updateTaskSchema = z
  .object({
    title: taskFields.title.optional(),
    description: taskFields.description.optional(),
    status: taskFields.status.optional(),
    priority: taskFields.priority.optional(),
    dueDate: taskFields.dueDate.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided for an update",
  );

// Task ID validation
export const taskIdSchema = z.object({
  taskId: z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid task identifier"),
});

// Advanced task query validation
export const taskQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int("Page must be an integer")
      .min(1, "Page must be at least 1")
      .default(1),

    limit: z.coerce
      .number()
      .int("Limit must be an integer")
      .min(1, "Limit must be at least 1")
      .max(100, "Limit cannot exceed 100")
      .default(10),

    status: z.enum(TASK_STATUS_VALUES).optional(),

    priority: z.enum(TASK_PRIORITY_VALUES).optional(),

    search: z
      .string()
      .trim()
      .max(100, "Search cannot exceed 100 characters")
      .optional(),

    sortBy: z
      .enum(["createdAt", "updatedAt", "title", "dueDate", "priority"])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();
