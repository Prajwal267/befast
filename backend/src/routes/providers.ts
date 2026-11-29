import { Router } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { asyncHandler, HttpError, DATE_RE } from "../utils";
import { getSlots } from "../services/booking";

const router = Router();

export const publicSelect = {
  id: true,
  specialty: true,
  city: true,
  bio: true,
  yearsExperience: true,
  qualifications: true,
  hourlyRate: true,
  ratingAvg: true,
  ratingCount: true,
  user: { select: { id: true, name: true, role: true } },
} satisfies Prisma.ProviderProfileSelect;

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const where: Prisma.ProviderProfileWhereInput = { verified: true };

    if (q.type === "NURSE" || q.type === "DOCTOR") where.user = { role: q.type };
    if (q.specialty) where.specialty = { contains: q.specialty, mode: "insensitive" };
    if (q.city) where.city = { contains: q.city, mode: "insensitive" };
    if (q.minRating) where.ratingAvg = { gte: Number(q.minRating) || 0 };
    if (q.maxRate) where.hourlyRate = { lte: Number(q.maxRate) || 100000 };
    if (q.date) {
      if (!DATE_RE.test(q.date)) throw new HttpError(400, "Date must be YYYY-MM-DD");
      const [y, m, d] = q.date.split("-").map(Number);
      where.availability = { some: { dayOfWeek: new Date(Date.UTC(y, m - 1, d)).getUTCDay() } };
    }

    const orderBy: Prisma.ProviderProfileOrderByWithRelationInput =
      q.sort === "price"
        ? { hourlyRate: "asc" }
        : q.sort === "experience"
        ? { yearsExperience: "desc" }
        : { ratingAvg: "desc" };

    const page = Math.max(1, Number(q.page) || 1);
    const limit = 12;
    const [items, total] = await Promise.all([
      prisma.providerProfile.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, select: publicSelect }),
      prisma.providerProfile.count({ where }),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const p = await prisma.providerProfile.findFirst({
      where: { id: req.params.id, verified: true },
      select: {
        ...publicSelect,
        availability: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: { id: true, rating: true, comment: true, authorName: true, createdAt: true },
        },
      },
    });
    if (!p) throw new HttpError(404, "Professional not found");
    res.json(p);
  })
);

router.get(
  "/:id/slots",
  asyncHandler(async (req, res) => {
    const date = String(req.query.date ?? "");
    res.json(await getSlots(req.params.id, date));
  })
);

export default router;
