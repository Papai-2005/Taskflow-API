import request from "supertest";
import mongoose from "mongoose";

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "@jest/globals";

import app from "../app.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";

import { getAllTasks } from "../modules/tasks/task.service.js";
import Task from "../modules/tasks/task.model.js";
import User from "../modules/users/user.model.js";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const API = "/api/v1";
const TEST_DATABASE_NAME = "taskflow_test";

// --------------------------------------------------
// TEST DATA
// --------------------------------------------------

let tokenA;
let tokenB;

const userA = {
  name: "TaskFlow Test User A",
  email: "taskflow.test.a@example.com",
  password: "TestPassword@123",
};

const userB = {
  name: "TaskFlow Test User B",
  email: "taskflow.test.b@example.com",
  password: "TestPassword@123",
};

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const registerUser = async (user) => {
  return request(app).post(`${API}/auth/register`).send(user);
};

const loginUser = async (email, password) => {
  return request(app).post(`${API}/auth/login`).send({ email, password });
};

const createTask = async (token, data = {}) => {
  return request(app)
    .post(`${API}/tasks`)
    .set("Authorization", `Bearer ${token}`)
    .send({
      title: "Automated test task",
      description: "Created by Jest and Supertest",
      status: "pending",
      priority: "medium",
      ...data,
    });
};

const createTestUsers = async () => {
  const registrationA = await registerUser(userA);
  const registrationB = await registerUser(userB);

  if (registrationA.status !== 201 || registrationB.status !== 201) {
    throw new Error("Failed to create test users");
  }

  const loginA = await loginUser(userA.email, userA.password);
  const loginB = await loginUser(userB.email, userB.password);

  if (loginA.status !== 200 || loginB.status !== 200) {
    throw new Error("Failed to authenticate test users");
  }

  tokenA = loginA.body.data.accessToken;
  tokenB = loginB.body.data.accessToken;

  if (!tokenA || !tokenB) {
    throw new Error("Authentication did not return access tokens");
  }
};

// --------------------------------------------------
// DATABASE SETUP AND TEARDOWN
// --------------------------------------------------

beforeAll(async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from the test environment");
  }

  await connectDatabase();

  if (mongoose.connection.name !== TEST_DATABASE_NAME) {
    await disconnectDatabase();

    throw new Error(
      `Tests must use the dedicated "${TEST_DATABASE_NAME}" database`,
    );
  }

  // Ensure database indexes are initialized.
  await Promise.all([User.init(), Task.init()]);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Task.deleteMany({})]);

  await createTestUsers();
});

afterEach(async () => {
  await Promise.all([Task.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await disconnectDatabase();
});

// --------------------------------------------------
// HEALTH CHECK TESTS
// --------------------------------------------------

describe("TaskFlow API - Health checks", () => {
  test("should return 200 for liveness", async () => {
    const response = await request(app).get(`${API}/health/live`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test("should return 200 when database is ready", async () => {
    const response = await request(app).get(`${API}/health/ready`);

    expect(response.status).toBe(200);
    expect(response.body.data.database).toBe("connected");
  });

  test("should include a request ID in the response", async () => {
    const response = await request(app).get(`${API}/health/live`);

    expect(response.headers["x-request-id"]).toBeDefined();
  });
});

// --------------------------------------------------
// AUTHENTICATION TESTS
// --------------------------------------------------

describe("TaskFlow API - Authentication", () => {
  test("should register a new user", async () => {
    const response = await registerUser({
      name: "New Test User",
      email: "new.user@example.com",
      password: "TestPassword@123",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  test("should reject duplicate email registration", async () => {
    const response = await registerUser(userA);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  test("should reject invalid registration data", async () => {
    const response = await registerUser({
      name: "A",
      email: "invalid-email",
      password: "123",
    });

    expect(response.status).toBe(400);
  });

  test("should login with valid credentials", async () => {
    const response = await loginUser(userA.email, userA.password);

    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toBeDefined();
  });

  test("should reject incorrect login credentials", async () => {
    const response = await loginUser(userA.email, "WrongPassword@123");

    expect(response.status).toBe(401);
  });

  test("should return the current authenticated user", async () => {
    const response = await request(app)
      .get(`${API}/auth/me`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test("should reject a missing authentication token", async () => {
    const response = await request(app).get(`${API}/tasks`);

    expect(response.status).toBe(401);
  });

  test("should reject an invalid authentication token", async () => {
    const response = await request(app)
      .get(`${API}/tasks`)
      .set("Authorization", "Bearer invalid.token.value");

    expect(response.status).toBe(401);
  });
});

// --------------------------------------------------
// TASK CRUD TESTS
// --------------------------------------------------

describe("TaskFlow API - Task CRUD", () => {
  test("should create a task", async () => {
    const response = await createTask(tokenA);

    expect(response.status).toBe(201);
    expect(response.body.data.task.title).toBe("Automated test task");
  });

  test("should retrieve all tasks belonging to the user", async () => {
    await createTask(tokenA);

    await createTask(tokenA, {
      title: "Second automated task",
    });

    const response = await request(app)
      .get(`${API}/tasks`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(2);
  });

  test("should retrieve a single task", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .get(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.data.task._id).toBe(id);
  });

  test("should update a task", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .patch(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        title: "Updated automated task",
        status: "completed",
      });

    expect(response.status).toBe(200);

    expect(response.body.data.task.title).toBe("Updated automated task");

    expect(response.body.data.task.status).toBe("completed");
  });

  test("should delete a task", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .delete(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);

    const deletedTask = await Task.findById(id);

    expect(deletedTask).toBeNull();
  });

  test("should reject invalid task identifiers", async () => {
    const response = await request(app)
      .get(`${API}/tasks/invalid-id`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(400);
  });

  test("should return 404 for a nonexistent task", async () => {
    const id = new mongoose.Types.ObjectId().toString();

    const response = await request(app)
      .get(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(404);
  });

  test("should indicate no previous page when no tasks exist", async () => {
    const response = await request(app)
      .get(`${API}/tasks?page=2`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(0);
    expect(response.body.pagination.totalPages).toBe(0);
    expect(response.body.pagination.hasPreviousPage).toBe(false);
  });
});

// --------------------------------------------------
// TASK OWNERSHIP AND AUTHORIZATION TESTS
// --------------------------------------------------

describe("TaskFlow API - Ownership and authorization", () => {
  test("should prevent another user from viewing a task", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .get(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(response.status).toBe(404);
  });

  test("should prevent another user from updating a task", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .patch(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        title: "Unauthorized update",
      });

    expect(response.status).toBe(404);
  });

  test("should prevent another user from deleting a task", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .delete(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(response.status).toBe(404);

    expect(await Task.findById(id)).not.toBeNull();
  });

  test("should never expose another user's tasks in the list", async () => {
    await createTask(tokenA);

    await createTask(tokenB, {
      title: "User B private task",
    });

    const response = await request(app)
      .get(`${API}/tasks`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(1);

    expect(response.body.data.tasks[0].title).not.toBe("User B private task");
  });
});

// --------------------------------------------------
// VALIDATION AND ERROR HANDLING TESTS
// --------------------------------------------------

describe("TaskFlow API - Validation and error handling", () => {
  test("should reject an invalid task status", async () => {
    const response = await createTask(tokenA, {
      status: "started",
    });

    expect(response.status).toBe(400);
  });

  test("should reject an invalid task priority", async () => {
    const response = await createTask(tokenA, {
      priority: "urgent",
    });

    expect(response.status).toBe(400);
  });

  test("should reject empty task updates", async () => {
    const created = await createTask(tokenA);
    const id = created.body.data.task._id;

    const response = await request(app)
      .patch(`${API}/tasks/${id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({});

    expect(response.status).toBe(400);
  });

  test("should reject unknown task fields", async () => {
    const response = await createTask(tokenA, {
      user: new mongoose.Types.ObjectId().toString(),
    });

    expect(response.status).toBe(400);
  });

  test("should return 404 for unknown routes", async () => {
    const response = await request(app).get(`${API}/unknown-route`);

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  test("should reject malformed JSON", async () => {
    const response = await request(app)
      .post(`${API}/tasks`)
      .set("Authorization", `Bearer ${tokenA}`)
      .set("Content-Type", "application/json")
      .send('{"title":"Invalid JSON",}');

    expect(response.status).toBe(400);
  });

  test("should reject oversized request bodies", async () => {
    const response = await request(app)
      .post(`${API}/tasks`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        title: "Oversized payload",
        description: "A".repeat(12000),
      });

    expect(response.status).toBe(413);
  });
});

// --------------------------------------------------
// ADVANCED QUERY FEATURE TESTS
// --------------------------------------------------

describe("TaskFlow API - Advanced query features", () => {
  beforeEach(async () => {
    await createTask(tokenA, {
      title: "Backend API development",
      status: "pending",
      priority: "high",
    });

    await createTask(tokenA, {
      title: "Frontend integration",
      status: "in_progress",
      priority: "medium",
    });

    await createTask(tokenA, {
      title: "Database testing",
      status: "completed",
      priority: "low",
    });
  });

  test("should apply default query values when query is omitted", async () => {
    const user = await User.findOne({
      email: userA.email,
    });

    expect(user).not.toBeNull();

    const result = await getAllTasks(user._id);

    expect(result.tasks).toHaveLength(3);

    expect(result.pagination).toEqual({
      currentPage: 1,
      limit: 10,
      totalResults: 3,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  test("should filter tasks by status", async () => {
    const response = await request(app)
      .get(`${API}/tasks?status=pending`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);

    expect(
      response.body.data.tasks.every((task) => task.status === "pending"),
    ).toBe(true);
  });

  test("should filter tasks by priority", async () => {
    const response = await request(app)
      .get(`${API}/tasks?priority=high`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);

    expect(
      response.body.data.tasks.every((task) => task.priority === "high"),
    ).toBe(true);
  });

  test("should combine status and priority filters", async () => {
    const response = await request(app)
      .get(`${API}/tasks?status=pending&priority=high`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(1);
  });

  test("should search task titles", async () => {
    const response = await request(app)
      .get(`${API}/tasks?search=backend`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(1);

    expect(response.body.data.tasks[0].title).toBe("Backend API development");
  });

  test("should paginate task results", async () => {
    const response = await request(app)
      .get(`${API}/tasks?page=1&limit=2`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(2);

    expect(response.body.pagination.currentPage).toBe(1);
    expect(response.body.pagination.limit).toBe(2);
    expect(response.body.pagination.totalResults).toBe(3);
    expect(response.body.pagination.totalPages).toBe(2);
    expect(response.body.pagination.hasNextPage).toBe(true);
  });

  test("should indicate when a previous page exists", async () => {
    const response = await request(app)
      .get(`${API}/tasks?page=2&limit=2`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);
    expect(response.body.pagination.currentPage).toBe(2);
    expect(response.body.pagination.totalPages).toBe(2);
    expect(response.body.pagination.hasPreviousPage).toBe(true);
  });

  test("should sort tasks by title in ascending order", async () => {
    const response = await request(app)
      .get(`${API}/tasks?sortBy=title&sortOrder=asc`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(200);

    const titles = response.body.data.tasks.map((task) => task.title);

    expect(titles).toEqual([...titles].sort());
  });

  test("should reject an invalid status query", async () => {
    const response = await request(app)
      .get(`${API}/tasks?status=started`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(400);
  });

  test("should reject an invalid priority query", async () => {
    const response = await request(app)
      .get(`${API}/tasks?priority=urgent`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(400);
  });

  test("should reject excessive pagination limits", async () => {
    const response = await request(app)
      .get(`${API}/tasks?limit=500`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(400);
  });

  test("should reject unknown query parameters", async () => {
    const response = await request(app)
      .get(`${API}/tasks?unknown=value`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.status).toBe(400);
  });
});

// --------------------------------------------------
// SECURITY HEADER AND CORS TESTS
// --------------------------------------------------

describe("TaskFlow API - Security headers and CORS", () => {
  test("should include Helmet security headers", async () => {
    const response = await request(app).get(`${API}/health/live`);

    expect(response.headers["x-content-type-options"]).toBe("nosniff");

    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  test("should reject an unapproved browser origin", async () => {
    const response = await request(app)
      .get(`${API}/health/live`)
      .set("Origin", "https://untrusted.example");

    expect(response.status).toBe(403);
  });
});

// --------------------------------------------------
// USER MODEL TESTS
// --------------------------------------------------

describe("User Model - Schema validation and serialization", () => {
  test("should trim the user's name and normalize email", () => {
    const user = new User({
      name: "  Test User  ",
      email: "  TEST@EXAMPLE.COM  ",
      password: "hashed-password",
    });

    expect(user.name).toBe("Test User");
    expect(user.email).toBe("test@example.com");
  });

  test("should reject a user without a name", async () => {
    const user = new User({
      email: "test@example.com",
      password: "hashed-password",
    });

    await expect(user.validate()).rejects.toThrow("Name is required");
  });

  test("should reject an invalid email address", async () => {
    const user = new User({
      name: "Test User",
      email: "invalid-email",
      password: "hashed-password",
    });

    await expect(user.validate()).rejects.toThrow(
      "Please provide a valid email address",
    );
  });

  test("should reject a name shorter than two characters", async () => {
    const user = new User({
      name: "A",
      email: "test@example.com",
      password: "hashed-password",
    });

    await expect(user.validate()).rejects.toThrow(
      "Name must contain at least 2 characters",
    );
  });

  test("should reject a name longer than fifty characters", async () => {
    const user = new User({
      name: "A".repeat(51),
      email: "test@example.com",
      password: "hashed-password",
    });

    await expect(user.validate()).rejects.toThrow(
      "Name cannot exceed 50 characters",
    );
  });

  test("should exclude password from toJSON output", () => {
    const user = new User({
      name: "Test User",
      email: "test@example.com",
      password: "hashed-password",
    });

    const result = user.toJSON();

    expect(result.password).toBeUndefined();
    expect(result.name).toBe("Test User");
    expect(result.email).toBe("test@example.com");
  });

  test("should exclude password from toObject output", () => {
    const user = new User({
      name: "Test User",
      email: "test@example.com",
      password: "hashed-password",
    });

    const result = user.toObject();

    expect(result.password).toBeUndefined();
    expect(result.name).toBe("Test User");
    expect(result.email).toBe("test@example.com");
  });

  test("should keep password excluded from normal query selection", () => {
    expect(User.schema.path("password").options.select).toBe(false);
  });

  test("should reject unknown user fields", () => {
    expect(() => {
      new User({
        name: "Test User",
        email: "test@example.com",
        password: "hashed-password",
        role: "admin",
      });
    }).toThrow(/Field `role` is not in schema/);
  });
});
