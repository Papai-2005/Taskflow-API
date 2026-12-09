import mongoose from "mongoose";

import { connectDatabase } from "../config/database.js";
import { logger } from "../config/logger.js";

import User from "../modules/users/user.model.js";
import Task from "../modules/tasks/task.model.js";

const verifyModels = async () => {
  try {
    await connectDatabase();

    // Register and synchronize model indexes
    await User.createIndexes();
    await Task.createIndexes();

    logger.info("User model registered successfully");
    logger.info("Task model registered successfully");

    logger.info(
      {
        userIndexes: await User.collection.indexes(),
        taskIndexes: await Task.collection.indexes(),
      },
      "Database indexes verified",
    );

    logger.info(
      {
        userModel: User.modelName,
        taskModel: Task.modelName,
        collections: mongoose.connection.collections
          ? Object.keys(mongoose.connection.collections)
          : [],
      },
      "Model verification completed",
    );
  } catch (error) {
    logger.error({ err: error }, "Model verification failed");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

verifyModels();
