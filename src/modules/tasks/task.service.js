import Task from "./task.model.js";

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Create a task
export const createTask = async (taskData, userId) => {
  return Task.create({
    ...taskData,
    user: userId,
  });
};

// Get tasks with filtering, searching, sorting and pagination
export const getAllTasks = async (userId, query = {}) => {
  const {
    page = 1,
    limit = 10,
    status,
    priority,
    search,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  // Always restrict results to the authenticated user
  const filter = {
    user: userId,
  };

  // Filter by task status
  if (status) {
    filter.status = status;
  }

  // Filter by task priority
  if (priority) {
    filter.priority = priority;
  }

  // Search task titles, safely escaping regex characters
  if (search) {
    filter.title = {
      $regex: escapeRegex(search),
      $options: "i",
    };
  }

  const skip = (page - 1) * limit;
  const sortDirection = sortOrder === "asc" ? 1 : -1;

  const sortOptions = {
    [sortBy]: sortDirection,
    _id: sortDirection,
  };

  const [tasks, totalResults] = await Promise.all([
    Task.find(filter).sort(sortOptions).skip(skip).limit(limit).lean(),

    Task.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalResults / limit);

  return {
    tasks,
    pagination: {
      currentPage: page,
      limit,
      totalResults,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
};

// Update a task
export const updateTask = async (task, updateData) => {
  task.set(updateData);
  return task.save();
};

// Delete a task
export const deleteTask = async (task) => {
  await task.deleteOne();
};
