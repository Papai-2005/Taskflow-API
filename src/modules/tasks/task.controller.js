import {
  createTask,
  getAllTasks,
  updateTask,
  deleteTask,
} from "./task.service.js";

// Create task
export const create = async (req, res) => {
  const task = await createTask(req.body, req.auth.userId);

  return res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: {
      task,
    },
  });
};

// Get all tasks with advanced query features
export const getAll = async (req, res) => {
  const result = await getAllTasks(req.auth.userId, req.validatedQuery);

  return res.status(200).json({
    success: true,
    message: "Tasks retrieved successfully",
    results: result.tasks.length,
    pagination: result.pagination,
    data: {
      tasks: result.tasks,
    },
  });
};

// Get single task
export const getOne = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Task retrieved successfully",
    data: {
      task: req.task,
    },
  });
};

// Update task
export const update = async (req, res) => {
  const task = await updateTask(req.task, req.body);

  return res.status(200).json({
    success: true,
    message: "Task updated successfully",
    data: {
      task,
    },
  });
};

// Delete task
export const remove = async (req, res) => {
  await deleteTask(req.task);

  return res.status(200).json({
    success: true,
    message: "Task deleted successfully",
  });
};
