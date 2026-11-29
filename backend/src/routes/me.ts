import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError, hhmmToMin } from "../utils";
import { requireAuth, requireRole } from "../middleware/auth";
import bcrypt from "bcryptjs";
import { passwordSchema, phoneSchema } from "../validation";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        patient: true,
        provider: { include: { availability: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] } } },
      },
    });
    if (!user) throw new HttpError(401, "Please sign in again");
    res.json(user);
  })
);

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phoneSchema.nullable().optional(),
  city: z.string().trim().max(80).optional(),
  address: z.string().trim().max(300).optional(),
  specialty: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(1500).nullable().optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
  hourlyRate: z.number().int().min(100).max(50000).optional(),
  qualifications: z.array(z.string().trim().min(1).max(80)).max(15).optional(),
});

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const d = updateSchema.parse(req.body);
    const { id, role } = req.user!;
    await prisma.user.update({ where: { id }, data: { name: d.name, phone: d.phone } });
    if (role === "PATIENT") {
      await prisma.patientProfile.update({ where: { userId: id }, data: { city: d.city, address: d.address } });
    } else if (role === "NURSE" || role === "DOCTOR") {
      await prisma.providerProfile.update({
        where: { userId: id },
        data: {
          city: d.city,
          specialty: d.specialty,
          bio: d.bio,
          yearsExperience: d.yearsExperience,
          hourlyRate: d.hourlyRate,
          qualifications: d.qualifications,
        },
      });
    }
    res.json({ ok: true });
  })
);

const availabilitySchema = z.object({
  slots: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      })
    )
    .max(40),
});

router.put(
  "/availability",
  requireRole("NURSE", "DOCTOR"),
  asyncHandler(async (req, res) => {
    const { slots } = availabilitySchema.parse(req.body);
    if (slots.some((s) => hhmmToMin(s.startTime) >= hhmmToMin(s.endTime))) {
      throw new HttpError(400, "Each window must end after it starts");
    }
    const provider = await prisma.providerProfile.findUniqueOrThrow({ where: { userId: req.user!.id } });
    await prisma.$transaction([
      prisma.availability.deleteMany({ where: { providerId: provider.id } }),
      prisma.availability.createMany({ data: slots.map((s) => ({ ...s, providerId: provider.id })) }),
    ]);
    res.json({ ok: true });
  })
);

router.post(
  "/password",
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = z
      .object({ currentPassword: z.string().min(1), newPassword: passwordSchema })
      .parse(req.body);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new HttpError(400, "Your current password is incorrect");
    }
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12) } });
    res.json({ ok: true });
  })
);

export default router;
