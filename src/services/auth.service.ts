import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import bcrypt from "bcryptjs";

// Todo: create user
// update user data
// delete user
// get user data

// create user data
export async function createUserData(
  id: string,
  username: string,
  email: string,
  password: string,
) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
  });
  const existingUserByUsername = await prisma.user.findUnique({
    where: {
      username,
    },
  });
  if (existingUser) {
    throw new AppError("User already exists", 400);
  }
  if (existingUserByUsername) {
    throw new AppError("Username already taken", 400);
  }
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      id,
      username,
      email,
      password: hashedPassword,
    },
  });
  const { password: _, ...userWithoutPassword } = user;
  return { user: userWithoutPassword };
}

export async function existingUsername(username: string) {
  const existingUserByUsername = await prisma.user.findUnique({
    where: {
      username,
    },
  });
  return !!existingUserByUsername;
}

// get user data
export async function getUserData(id: string) {
  const user = await prisma.user.findUnique({
    where: {
      id,
    },
  });
  if (!user) {
    throw new AppError("User not found", 404);
  }
  const { password: _, ...userWithoutPassword } = user;
  return { user: userWithoutPassword };
}

// login user data
export async function loginUserData(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });
  if (!user) {
    throw new AppError("User not found", 404);
  }
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid password", 401);
  }
  const { password: _, ...userWithoutPassword } = user;
  return { user: userWithoutPassword };
}
