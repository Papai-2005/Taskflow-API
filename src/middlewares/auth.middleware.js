import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import AppError from "../utils/app-error.js";

const authMiddleware = (req, res, next) => {
  const authorization = req.get("authorization");

  if (!authorization) {
    return next(new AppError("Authentication required", 401));
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return next(new AppError("Invalid authorization header", 401));
  }

  try {
    const decoded = jwt.verify(match[1], env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded !== "object" ||
      typeof decoded.sub !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(decoded.sub)
    ) {
      throw new Error("Invalid token payload");
    }

    req.auth = {
      userId: decoded.sub,
    };

    next();
  } catch {
    return next(new AppError("Invalid or expired authentication token", 401));
  }
};

export default authMiddleware;
