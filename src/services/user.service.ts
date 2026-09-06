import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { supabaseAdmin } from "../config/supabaseAdmin.js";
import { closeRoom } from "../ws/setupWs.js";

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

export async function updatePassword(userId: string, newPassword: string) {
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  return prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
}

export async function deleteAccountCompletely(userId: string): Promise<void> {
  const ownedDocs = await prisma.document.findMany({
    where: { ownerId: userId },
    select: { roomId: true },
  });
  for (const doc of ownedDocs) {
    closeRoom(doc.roomId, 4004, "Document deleted (owner account removed)");
  }

  await supabaseAdmin.storage.from("avatars").remove([`${userId}/avatar.jpg`]);

  await prisma.user.delete({ where: { id: userId } });

  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (error) {
    throw new AppError(
      `Account data deleted, but auth removal failed: ${error.message}`,
      500,
    );
  }
}