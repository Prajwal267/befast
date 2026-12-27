import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../utils";
import { signToken } from "../middleware/auth";
import crypto from "crypto";
import { config } from "../config";
import { sendMail } from "../services/notify";
import { passwordSchema, phoneSchema } from "../validation";
import { assertEmailVerified } from "./otp";

const router = Router();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: passwordSchema,
  emailToken: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema.optional(),
  role: z.enum(["PATIENT", "NURSE", "DOCTOR"]), // ADMIN can never be self-assigned
  city: z.string().trim().max(80).optional(),
  address: z.string().trim().max(300).optional(),
  specialty: z.string().trim().max(80).optional(),
  licenseNumber: z.string().trim().max(60).optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
  hourlyRate: z.number().int().min(100).max(50000).optional(),
  qualifications: z.array(z.string().trim().max(80)).max(15).optional(),
  bio: z.string().trim().max(1500).optional(),
});

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const d = registerSchema.parse(req.body);
    assertEmailVerified(d.emailToken, d.email);
    if (await prisma.user.findUnique({ where: { email: d.email } })) {
      throw new HttpError(409, "An account with this email already exists");
    }

    const isProvider = d.role !== "PATIENT";
    if (isProvider && !(d.specialty && d.city && d.licenseNumber && d.hourlyRate !== undefined && d.yearsExperience !== undefined)) {
      throw new HttpError(400, "Specialty, city, license number, experience and hourly rate are required");
    }

    const user = await prisma.user.create({
      data: {
        email: d.email,
        name: d.name,
        phone: d.phone,
        role: d.role,
        passwordHash: await bcrypt.hash(d.password, 12),
        patient: isProvider ? undefined : { create: { city: d.city ?? "", address: d.address ?? "" } },
        provider: isProvider
          ? {
              create: {
                specialty: d.specialty!,
                city: d.city!,
                licenseNumber: d.licenseNumber!,
                hourlyRate: d.hourlyRate!,
                yearsExperience: d.yearsExperience!,
                qualifications: d.qualifications ?? [],
                bio: d.bio,
              },
            }
          : undefined,
      },
    });
    res.status(201).json({ token: signToken(user) });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = z
      .object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) })
      .parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    // Same message for unknown email and wrong password to avoid account enumeration
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, "Incorrect email or password");
    }
    res.json({ token: signToken(user) });
  })
);

const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");

/** Always answers ok, so attackers can't discover which emails have accounts. */
router.post(
  "/forgot",
  asyncHandler(async (req, res) => {
    const { email } = z.object({ email: z.string().trim().toLowerCase().email() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await prisma.passwordReset.create({
        data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 3_600_000) },
      });
      await sendMail(
        user.email,
        "Reset your BEFAST password",
        `Hi ${user.name},\n\nUse this link within 1 hour to choose a new password:\n${config.frontendUrls[0]}/reset-password?token=${token}\n\nIf you didn't ask for this, you can ignore this email.`
      );
    }
    res.json({ ok: true });
  })
);

router.post(
  "/reset",
  asyncHandler(async (req, res) => {
    const { token, password } = z.object({ token: z.string().min(20), password: passwordSchema }).parse(req.body);
    const row = await prisma.passwordReset.findUnique({ where: { tokenHash: sha256(token) } });
    if (!row || row.usedAt || row.expiresAt < new Date()) {
      throw new HttpError(400, "This reset link is invalid or has expired. Request a new one");
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password, 12) } }),
      prisma.passwordReset.deleteMany({ where: { userId: row.userId } }),
    ]);
    res.json({ ok: true });
  })
);

export default router;
