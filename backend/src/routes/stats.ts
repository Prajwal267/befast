import { Router } from "express";
import { prisma } from "../db";
import { asyncHandler } from "../utils";
import { requireAuth } from "../middleware/auth";

const router = Router();

/** Small numbers for the dashboard tiles. Shape depends on the caller's role. */
router.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id, role } = req.user!;
    const now = new Date();

    if (role === "ADMIN") {
      const [pending, users, completed] = await Promise.all([
        prisma.providerProfile.count({ where: { verified: false } }),
        prisma.user.count(),
        prisma.booking.count({ where: { status: "COMPLETED" } }),
      ]);
      return res.json({ role, pending, users, completed });
    }

    if (role === "PATIENT") {
      const [upcoming, completed, spent, saved] = await Promise.all([
        prisma.booking.count({ where: { patient: { userId: id }, status: "CONFIRMED", startsAt: { gte: now } } }),
        prisma.booking.count({ where: { patient: { userId: id }, status: "COMPLETED" } }),
        prisma.payment.aggregate({
          where: { status: "PAID", booking: { patient: { userId: id }, status: { in: ["CONFIRMED", "COMPLETED"] } } },
          _sum: { amount: true },
        }),
        prisma.favorite.count({ where: { userId: id } }),
      ]);
      return res.json({ role, upcoming, completed, spent: (spent._sum.amount ?? 0) / 100, saved });
    }

    const [upcoming, completed, earned, profile] = await Promise.all([
      prisma.booking.count({ where: { provider: { userId: id }, status: "CONFIRMED", startsAt: { gte: now } } }),
      prisma.booking.count({ where: { provider: { userId: id }, status: "COMPLETED" } }),
      prisma.payment.aggregate({
        where: { status: "PAID", booking: { provider: { userId: id }, status: "COMPLETED" } },
        _sum: { amount: true },
      }),
      prisma.providerProfile.findUnique({ where: { userId: id }, select: { ratingAvg: true, ratingCount: true } }),
    ]);
    res.json({
      role,
      upcoming,
      completed,
      earned: (earned._sum.amount ?? 0) / 100,
      ratingAvg: profile?.ratingAvg ?? 0,
      ratingCount: profile?.ratingCount ?? 0,
    });
  })
);

export default router;
