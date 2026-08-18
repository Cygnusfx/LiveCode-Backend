import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import * as userService from "../services/user.service.js";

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