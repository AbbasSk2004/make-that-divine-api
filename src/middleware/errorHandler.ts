import type { NextFunction, Request, RequestHandler, Response } from "express";
import mongoose from "mongoose";

import { env } from "../config/env";

/** Error with an intentional HTTP status, for controlled failures. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Express 5 forwards rejected promises to the error handler on its own, but
 * wrapping keeps that guarantee independent of the installed Express version.
 */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      message: "Some fields are invalid.",
      errors: Object.fromEntries(
        Object.entries(error.errors).map(([field, detail]) => [field, detail.message]),
      ),
    });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: `Invalid value for "${error.path}".` });
    return;
  }

  // Duplicate key — the only unique index we own is User.email.
  if (typeof error === "object" && error !== null && (error as { code?: number }).code === 11000) {
    res.status(409).json({ message: "That value is already taken." });
    return;
  }

  if (error instanceof Error && error.message.startsWith("Origin ")) {
    res.status(403).json({ message: error.message });
    return;
  }

  console.error("[error]", error);
  res.status(500).json({
    message: env.isProduction ? "Something went wrong." : String((error as Error)?.message ?? error),
  });
}
