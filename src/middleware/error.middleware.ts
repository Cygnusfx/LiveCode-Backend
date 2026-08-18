import { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  console.error(`[ERROR] ${err.message}`);

  res.status(500).json({
    error: "Internal server error",
    message: env.isDev ? err.message : undefined,
  });
}
