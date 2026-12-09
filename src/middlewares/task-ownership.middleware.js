import mongoose from "mongoose";

import Task from "../modules/tasks/task.model.js";
import AppError from "../utils/app-error.js";

const taskOwnership = async (req, res, next) => {
  const { taskId } = req.params;
  const userId = req.auth?.userId;

  if (!userId) {
    return next(new AppError("Authentication required", 401));
  }

  if (!mongoose.isValidObjectId(taskId)) {
    return next(new AppError("Invalid task identifier", 400));
  }

  const task = await Task.findOne({
    _id: taskId,
    user: userId,
  });

  if (!task) {
    return next(new AppError("Task not found", 404));
  }

  req.task = task;

  next();
};

export default taskOwnership;
