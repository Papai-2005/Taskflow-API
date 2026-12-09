import mongoose from "mongoose";

import {
  TASK_STATUS,
  TASK_STATUS_VALUES,
  TASK_PRIORITY,
  TASK_PRIORITY_VALUES,
} from "./task.constants.js";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      minlength: [3, "Task title must contain at least 3 characters"],
      maxlength: [100, "Task title cannot exceed 100 characters"],
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Task description cannot exceed 1000 characters"],
    },

    status: {
      type: String,
      enum: {
        values: TASK_STATUS_VALUES,
        message: "Invalid task status",
      },
      default: TASK_STATUS.PENDING,
      required: true,
    },

    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITY_VALUES,
        message: "Invalid task priority",
      },
      default: TASK_PRIORITY.MEDIUM,
      required: true,
    },

    dueDate: {
      type: Date,
      default: null,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Task owner is required"],
      immutable: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  },
);

// Index for retrieving a user's tasks
taskSchema.index({ user: 1, createdAt: -1 }, { name: "user_tasks_created_at" });

// Index for filtering tasks by status
taskSchema.index(
  { user: 1, status: 1, createdAt: -1 },
  { name: "user_tasks_by_status" },
);

// Index for filtering tasks by priority
taskSchema.index(
  { user: 1, priority: 1, createdAt: -1 },
  { name: "user_tasks_by_priority" },
);

// Index for retrieving tasks by due date
taskSchema.index({ user: 1, dueDate: 1 }, { name: "user_tasks_by_due_date" });

const Task = mongoose.model("Task", taskSchema);

export default Task;
