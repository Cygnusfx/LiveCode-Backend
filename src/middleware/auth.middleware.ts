import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/verifyToken.js";


export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    res
      .status(401)
      .json({ message: "Missing or malformed Authorization header" });
    return;
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    req.user = await verifyToken(token);
    next();
  } catch (err) {
    console.error("JWT verification failed:", err);
    res.status(401).json({ message: "Invalid or expired token" });
  }
}
