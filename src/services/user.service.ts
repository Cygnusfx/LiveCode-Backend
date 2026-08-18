import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

export async function updateProfile(
  userId: string,
  data: { username?: string; avatarUrl?: string },
) {
  if (data.username) {
    const existing = await prisma.user.findUnique({
      where: { username: data.username },
    });
    if (existing && existing.id !== userId) {
      throw new AppError("That username is already taken", 409);
    }
  }

  return prisma.user.update({ where: { id: userId }, data });
}
