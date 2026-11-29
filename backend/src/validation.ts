import { z } from "zod";

/** Indian mobile number, optionally prefixed with +91. Mirrored in the frontend validators. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(100)
  .regex(/[A-Za-z]/, "Password must include a letter")
  .regex(/\d/, "Password must include a number");
