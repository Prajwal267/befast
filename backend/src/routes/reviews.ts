import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../utils";
import { requireAuth, requireRole } from "../middleware/auth";
import { notify } from "../services/notify";

const router = Router();

const schema = z.object({
  bookingId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

router.post(
  "/",
  requireAuth,
  requireRole("PATIENT"),
  asyncHandler(async (req, res) => {
    const d = schema.parse(req.body);
    const booking = await prisma.booking.findUnique({
      where: { id: d.bookingId },
      include: { patient: { select: { user: { select: { id: true, name: true } } } }, provider: { select: { userId: true } }, review: true },
    });
    if (!booking || booking.patient.user.id !== req.user!.id) throw new HttpError(404, "Booking not found");
    if (booking.status !== "COMPLETED") throw new HttpError(400, "You can review a visit once it's completed");
    if (booking.review) throw new HttpError(409, "You've already reviewed this visit");

    await prisma.review.create({
      data: {
        bookingId: booking.id,
        providerId: booking.providerId,
        authorName: booking.patient.user.name.split(" ")[0],
        rating: d.rating,
        comment: d.comment,
      },
    });
    const agg = await prisma.review.aggregate({
      where: { providerId: booking.providerId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await prisma.providerProfile.update({
      where: { id: booking.providerId },
      data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count._all },
    });
    await notify(booking.provider.userId, "New review", `You received a ${d.rating}-star review.`);
    res.status(201).json({ ok: true });
  })
);

export default router;
