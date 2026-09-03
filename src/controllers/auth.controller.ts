import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createUserData,
  existingUsername,
  getUserData,
  loginUserData,
} from "../services/auth.service.js";
import { AppError } from "../utils/AppError.js";

export const checkUsername = asyncHandler(
  async (req: Request, res: Response) => {
    const { username } = req.params;
    if (!username) {
      throw new AppError("Missing required fields", 400);
    }
    const isTaken = await existingUsername(username as string);
    res.status(200).json({ isTaken });
  },
);

// Post /api/users — create a new user
export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const { id, username, email, password } = req.body;
  if (!id || !username || !email || !password) {
    throw new AppError("Missing required fields", 400);
  }
  const { user } = await createUserData(id, username, email, password);
  res.status(201).json({ user });
});

// Get /api/users/:id — get user data by ID
export const getUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  const { id } = req.params;
  if (!id) {
    throw new AppError("Missing required fields", 400);
  }
  const { user } = await getUserData(id as string);
  res.status(200).json({ user });
});

// Post /api/login — login user
export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError("Missing required fields", 400);
  }
  const { user } = await loginUserData(email, password);
  res.status(200).json({ user });
});
