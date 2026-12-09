import { registerUser, loginUser, getCurrentUser } from "./auth.service.js";

export const register = async (req, res) => {
  const result = await registerUser(req.body);

  return res.status(201).json({
    success: true,
    message: "Account registered successfully",
    data: result,
  });
};

export const login = async (req, res) => {
  const result = await loginUser(req.body);

  return res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const me = async (req, res) => {
  const user = await getCurrentUser(req.auth.userId);

  return res.status(200).json({
    success: true,
    message: "Authenticated user retrieved successfully",
    data: {
      user,
    },
  });
};
