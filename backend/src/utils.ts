import { Request, Response, NextFunction, RequestHandler } from "express";
import { config } from "./config";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

/** Break a UTC instant into local (configured timezone) day-of-week, minutes since midnight and date. */
export function localParts(d: Date) {
  const l = new Date(d.getTime() + config.tzOffsetMin * 60_000);
  return {
    day: l.getUTCDay(),
    minutes: l.getUTCHours() * 60 + l.getUTCMinutes(),
    date: l.toISOString().slice(0, 10),
  };
}

/** Convert local date (YYYY-MM-DD) + minutes since midnight into a UTC Date. */
export function localToUtc(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutes) - config.tzOffsetMin * 60_000);
}

export const hhmmToMin = (t: string): number => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export const minToHhmm = (n: number): string =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
