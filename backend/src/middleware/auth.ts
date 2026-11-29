import jwt from "jsonwebtoken";
import { RequestHandler } from "express";
import { Role } from "@prisma/client";
import { config } from "../config";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}

export function signToken(user: { id: string; role: Role }): string {
  return jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: "12h" });
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Please sign in to continue" });
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { id: string; role: Role };
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: "Your session has expired. Please sign in again" });
  }
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You don't have permission to do this" });
    }
    next();
  };
