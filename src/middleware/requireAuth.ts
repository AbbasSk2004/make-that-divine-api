import type { CookieOptions, RequestHandler, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import { env } from "../config/env";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      admin?: { id: string; email: string };
    }
  }
}

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: "/",
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
  };
}

export function setSessionCookie(res: Response, userId: string, email: string): void {
  const token = jwt.sign({ sub: userId, email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresInSeconds,
  });

  res.cookie(env.cookieName, token, {
    ...cookieOptions(),
    maxAge: env.jwtExpiresInSeconds * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(env.cookieName, cookieOptions());
}

/** Gate for every admin route: requires a valid JWT in the httpOnly cookie. */
export const requireAuth: RequestHandler = (req, res, next) => {
  const token = req.cookies?.[env.cookieName] as string | undefined;

  if (!token) {
    res.status(401).json({ message: "Not authenticated." });
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
    if (!payload.sub) throw new Error("Malformed token payload");

    req.admin = { id: String(payload.sub), email: String(payload.email ?? "") };
    next();
  } catch {
    clearSessionCookie(res);
    res.status(401).json({ message: "Session expired. Please sign in again." });
  }
};
