import { Router } from "express";

import authMiddleware from "../../middlewares/auth.middleware.js";
import taskOwnership from "../../middlewares/task-ownership.middleware.js";
import validate from "../../middlewares/validate.middleware.js";

import {
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
  taskQuerySchema,
} from "./task.validation.js";

import { create, getAll, getOne, update, remove } from "./task.controller.js";

const router = Router();

// All task routes require authentication
router.use(authMiddleware);

// Create a task
router.post("/", validate(createTaskSchema), create);

// Get tasks with filtering, search, sorting and pagination
router.get("/", validate(taskQuerySchema, "query"), getAll);

// Get one task
router.get("/:taskId", validate(taskIdSchema, "params"), taskOwnership, getOne);

// Update a task
router.patch(
  "/:taskId",
  validate(taskIdSchema, "params"),
  validate(updateTaskSchema),
  taskOwnership,
  update,
);

// Delete a task
router.delete(
  "/:taskId",
  validate(taskIdSchema, "params"),
  taskOwnership,
  remove,
);

export default router;
