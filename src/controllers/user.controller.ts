import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import * as userService from "../services/user.service.js";
import bcrypt from "bcryptjs";

export const updateMyProfile = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    const updated = await userService.updateProfile(
      req.user.id as string,
      req.body,
    );
    res.json(updated);
  },
);

export const getMyProfile = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { username: true, avatarUrl: true },
    });
    res.json(user);
  },
);

export const updateMyPassword = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    const { newPassword } = req.body;
    if (!newPassword) {
      throw new AppError("Missing required fields", 400);
    }
    const existingPassword = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { password: true },
    });
    if (!existingPassword) {
      throw new AppError("User not found", 404);
    }
    const isMatch = await bcrypt.compare(
      newPassword,
      existingPassword.password,
    );
    if (isMatch) {
      throw new AppError(
        "New password cannot be the same as the current password",
        400,
      );
    }
    await userService.updatePassword(req.user.id as string, newPassword);
    res.json({ success: true, message: "Password updated successfully" });
  },
);

export const deleteMyAccount = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    await userService.deleteAccountCompletely(req.user.id);
    res.status(204).send();
  },
);
