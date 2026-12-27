import { Router } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../db";
import { config } from "../config";
import { asyncHandler, HttpError } from "../utils";
import { sendMailStrict } from "../services/notify";

const router = Router();

// Proof-of-email tokens are signed with a different secret from login tokens, so one can never be used as the other
const proofSecret = () => `${config.jwtSecret}:email-proof`;
const emailSchema = z.string().trim().toLowerCase().email().max(120);
const hashCode = (email: string, code: string) =>
  crypto.createHmac("sha256", config.jwtSecret).update(`${email}:${code}`).digest("hex");

/** Step 1: email a 6-digit code to a new person's address. */
router.post(
  "/send",
  asyncHandler(async (req, res) => {
    const { email } = z.object({ email: emailSchema }).parse(req.body);
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      throw new HttpError(409, "An account with this email already exists. Please sign in");
    }

    const latest = await prisma.emailOtp.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
    if (latest && Date.now() - latest.createdAt.getTime() < 60_000) {
      throw new HttpError(429, "Please wait a minute before asking for another code");
    }
    const lastHour = await prisma.emailOtp.count({ where: { email, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
    if (lastHour >= 5) throw new HttpError(429, "Too many codes requested. Please try again in an hour");

    // tidy up old rows now and then
    await prisma.emailOtp.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 86_400_000) } } });

    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await prisma.emailOtp.create({
      data: { email, codeHash: hashCode(email, code), expiresAt: new Date(Date.now() + 10 * 60_000) },
    });
    await sendMailStrict(
      email,
      "Your BEFAST verification code",
      `Your BEFAST verification code is ${code}.\n\nIt expires in 10 minutes. If you didn't ask for this, you can ignore this email.`
    );
    res.json({ ok: true });
  })
);

/** Step 2: check the code. On success the browser gets a short-lived proof token to send with the sign-up form. */
router.post(
  "/verify",
  asyncHandler(async (req, res) => {
    const { email, code } = z
      .object({ email: emailSchema, code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code") })
      .parse(req.body);

    const row = await prisma.emailOtp.findFirst({
      where: { email, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!row) throw new HttpError(400, "That code has expired. Please ask for a new one");
    if (row.attempts >= 5) throw new HttpError(429, "Too many wrong attempts. Please ask for a new code");

    const expected = Buffer.from(row.codeHash);
    const given = Buffer.from(hashCode(email, code));
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
      await prisma.emailOtp.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
      throw new HttpError(400, "Incorrect code. Please check and try again");
    }

    await prisma.emailOtp.deleteMany({ where: { email } });
    const emailToken = jwt.sign({ email, purpose: "email-verified" }, proofSecret(), { expiresIn: "30m" });
    res.json({ emailToken });
  })
);

/** Used by the sign-up route. Does nothing unless REQUIRE_EMAIL_OTP=true. */
export function assertEmailVerified(token: string | undefined, email: string) {
  if (!config.requireOtp) return;
  try {
    const p = jwt.verify(token ?? "", proofSecret()) as { email?: string; purpose?: string };
    if (p.purpose === "email-verified" && p.email === email) return;
  } catch {
    // fall through to the error below
  }
  throw new HttpError(400, "Please verify your email address first");
}

export default router;
