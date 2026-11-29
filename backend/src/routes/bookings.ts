import { Router, Request } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../utils";
import { requireAuth, requireRole } from "../middleware/auth";
import { createBooking, expireHolds } from "../services/booking";
import { refundPayment } from "../services/razorpay";
import { notify } from "../services/notify";
import { rescheduleBooking } from "../services/booking";

const router = Router();
router.use(requireAuth);

const include = {
  provider: {
    select: { id: true, specialty: true, city: true, user: { select: { id: true, name: true, role: true } } },
  },
  patient: { select: { address: true, city: true, user: { select: { id: true, name: true } } } },
  payment: { select: { status: true, amount: true, currency: true, method: true, collectedVia: true } },
  review: { select: { id: true, rating: true } },
} satisfies Prisma.BookingInclude;

async function loadOwned(req: Request, id: string) {
  const b = await prisma.booking.findUnique({ where: { id }, include: { ...include, payment: true } });
  const uid = req.user!.id;
  if (!b || (b.patient.user.id !== uid && b.provider.user.id !== uid)) {
    throw new HttpError(404, "Booking not found");
  }
  return b;
}

const createSchema = z.object({
  providerId: z.string().min(1),
  startsAt: z.string().datetime(),
  hours: z.number().int().min(1).max(4),
  address: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(["ONLINE", "AT_VISIT"]).default("ONLINE"),
});

router.post(
  "/",
  requireRole("PATIENT"),
  asyncHandler(async (req, res) => {
    const input = createSchema.parse(req.body);
    const patient = await prisma.patientProfile.findUniqueOrThrow({ where: { userId: req.user!.id } });
    const booking = await createBooking(patient.id, input);
    if (input.paymentMethod === "AT_VISIT") {
      const provider = await prisma.providerProfile.findUnique({ where: { id: booking.providerId }, select: { userId: true } });
      await notify(req.user!.id, "Booking confirmed", "Your home visit is confirmed. Please pay the professional (cash or UPI) at the visit.");
      if (provider) await notify(provider.userId, "New booking", "You have a new confirmed visit. The patient will pay you in cash or UPI at the visit.");
    }
    res.status(201).json(booking);
  })
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await expireHolds();
    const uid = req.user!.id;
    const where: Prisma.BookingWhereInput =
      req.user!.role === "PATIENT" ? { patient: { userId: uid } } : { provider: { userId: uid } };
    const items = await prisma.booking.findMany({
      where: { ...where, NOT: { status: "CANCELLED", payment: { status: "UNPAID", method: "ONLINE" } } },
      include,
      orderBy: { startsAt: "desc" },
      take: 100,
    });
    res.json(items);
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    res.json(await loadOwned(req, req.params.id));
  })
);

router.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    const b = await loadOwned(req, req.params.id);
    if (b.status === "CANCELLED" || b.status === "COMPLETED") {
      throw new HttpError(400, "This booking can no longer be cancelled");
    }
    const byProvider = b.provider.user.id === req.user!.id;

    // Refund policy: provider cancels = full refund; patient 24h+ before = full; later = 50%
    let refundPct = 0;
    if (b.payment?.status === "PAID") {
      const hoursLeft = (b.startsAt.getTime() - Date.now()) / 3_600_000;
      refundPct = byProvider || hoursLeft >= 24 ? 100 : hoursLeft >= 0 ? 50 : 0;
    }
    if (refundPct > 0 && b.payment?.razorpayPaymentId) {
      await refundPayment(b.payment.razorpayPaymentId, Math.round((b.payment.amount * refundPct) / 100));
      await prisma.payment.update({ where: { id: b.payment.id }, data: { status: "REFUNDED" } });
    }
    await prisma.booking.update({ where: { id: b.id }, data: { status: "CANCELLED", holdExpiresAt: null } });

    const otherUserId = byProvider ? b.patient.user.id : b.provider.user.id;
    await notify(
      otherUserId,
      "Booking cancelled",
      byProvider
        ? "Your provider cancelled the visit. Any payment will be refunded in full."
        : "The patient cancelled this visit."
    );
    res.json({ ok: true, refundPercent: refundPct });
  })
);

router.post(
  "/:id/reschedule",
  requireRole("PATIENT"),
  asyncHandler(async (req, res) => {
    const { startsAt } = z.object({ startsAt: z.string().datetime() }).parse(req.body);
    const { updated, providerUserId } = await rescheduleBooking(req.params.id, req.user!.id, startsAt);
    await notify(providerUserId, "Visit rescheduled", "A patient moved their visit to a new time. Check your dashboard.");
    res.json(updated);
  })
);

const icsText = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Downloadable calendar entry for a confirmed visit (the app fetches it with the auth header). */
router.get(
  "/:id/calendar",
  asyncHandler(async (req, res) => {
    const b = await loadOwned(req, req.params.id);
    if (b.status !== "CONFIRMED") throw new HttpError(400, "Only confirmed visits can be added to a calendar");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//BEFAST Healthcare//Home visits//EN",
      "BEGIN:VEVENT",
      `UID:${b.id}@befast`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(b.startsAt)}`,
      `DTEND:${icsDate(b.endsAt)}`,
      `SUMMARY:${icsText(`Home care visit with ${b.provider.user.name}`)}`,
      `LOCATION:${icsText(b.address)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT2H",
      "ACTION:DISPLAY",
      "DESCRIPTION:Home care visit in 2 hours",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="befast-visit.ics"');
    res.send(ics);
  })
);

router.post(
  "/:id/complete",
  requireRole("NURSE", "DOCTOR"),
  asyncHandler(async (req, res) => {
    const b = await loadOwned(req, req.params.id);
    if (b.status !== "CONFIRMED") throw new HttpError(400, "Only confirmed visits can be completed");
    if (b.startsAt.getTime() > Date.now()) throw new HttpError(400, "This visit hasn't started yet");
    const { collected } = z.object({ collected: z.enum(["CASH", "UPI", "NONE"]).optional() }).parse(req.body ?? {});

    let stillDue = false;
    if (b.payment?.method === "AT_VISIT" && b.payment.status === "UNPAID") {
      if (!collected) throw new HttpError(400, "Record how the patient paid: cash, UPI, or not collected");
      if (collected === "NONE") stillDue = true;
      else await prisma.payment.update({ where: { id: b.payment.id }, data: { status: "PAID", collectedVia: collected } });
    }
    await prisma.booking.update({ where: { id: b.id }, data: { status: "COMPLETED" } });
    await notify(
      b.patient.user.id,
      "Visit completed",
      stillDue
        ? "Your visit is marked completed, but your payment is still due. Please pay your professional or contact support."
        : "How was your visit? Leave a review to help other families."
    );
    res.json({ ok: true });
  })
);

export default router;
