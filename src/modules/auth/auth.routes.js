import { Router } from "express";

import authMiddleware from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import { authLimiter } from "../../middlewares/rate-limit.middleware.js";

import { registerSchema, loginSchema } from "./auth.validation.js";

import { register, login, me } from "./auth.controller.js";

const router = Router();

// Register a new user
router.post("/register", authLimiter, validate(registerSchema), register);

// Login an existing user
router.post("/login", authLimiter, validate(loginSchema), login);

// Get current authenticated user
router.get("/me", authMiddleware, me);

export default router;
