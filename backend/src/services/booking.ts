import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { config } from "../config";
import { HttpError, hhmmToMin, localParts, localToUtc, minToHhmm, DATE_RE } from "../utils";

/** Bookings that currently block a slot: confirmed, or pending with an unexpired payment hold. */
export const activeBookingWhere = (): Prisma.BookingWhereInput => ({
  OR: [{ status: "CONFIRMED" }, { status: "PENDING", holdExpiresAt: { gt: new Date() } }],
});

/** Releases unpaid holds that have run out so slots become bookable again. */
export async function expireHolds() {
  await prisma.booking.updateMany({
    where: { status: "PENDING", holdExpiresAt: { lt: new Date() } },
    data: { status: "CANCELLED", holdExpiresAt: null },
  });
}

function assertLeadTime(startsAt: Date) {
  if (Number.isNaN(startsAt.getTime())) throw new HttpError(400, "Invalid start time");
  if (startsAt.getTime() < Date.now() + 3_600_000) {
    throw new HttpError(400, "Visits must be booked at least 1 hour in advance");
  }
}

async function assertInsideAvailability(providerId: string, startsAt: Date, endsAt: Date) {
  const s = localParts(startsAt);
  const e = localParts(endsAt);
  if (s.date !== e.date) throw new HttpError(400, "A visit can't run past midnight");
  const windows = await prisma.availability.findMany({ where: { providerId, dayOfWeek: s.day } });
  const inside = windows.some((w) => hhmmToMin(w.startTime) <= s.minutes && hhmmToMin(w.endTime) >= e.minutes);
  if (!inside) throw new HttpError(400, "This professional isn't available at that time");
}

export async function createBooking(
  patientProfileId: string,
  input: { providerId: string; startsAt: string; hours: number; address: string; notes?: string; paymentMethod: "ONLINE" | "AT_VISIT" }
) {
  await expireHolds();
  const atVisit = input.paymentMethod === "AT_VISIT";
  if (atVisit && !config.payAtVisit) throw new HttpError(400, "Pay at visit isn't available right now. Please pay online");

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(startsAt.getTime() + input.hours * 3_600_000);
  assertLeadTime(startsAt);

  const provider = await prisma.providerProfile.findUnique({ where: { id: input.providerId } });
  if (!provider || !provider.verified) throw new HttpError(404, "Professional not found");
  await assertInsideAvailability(provider.id, startsAt, endsAt);

  try {
    return await prisma.$transaction(
      async (tx) => {
        const clash = await tx.booking.findFirst({
          where: {
            providerId: provider.id,
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
            ...activeBookingWhere(),
          },
          select: { id: true },
        });
        if (clash) throw new HttpError(409, "That time was just taken. Please choose another slot");

        if (atVisit) {
          // Limit unpaid pay-at-visit bookings so slots can't be blocked by no-shows
          const open = await tx.booking.count({
            where: { patientId: patientProfileId, status: "CONFIRMED", startsAt: { gte: new Date() }, payment: { method: "AT_VISIT", status: "UNPAID" } },
          });
          if (open >= config.maxAtVisitOpen) {
            throw new HttpError(400, `You can have up to ${config.maxAtVisitOpen} pay-at-visit bookings open at a time. Complete a visit first, or pay online`);
          }
        }

        return tx.booking.create({
          data: {
            patientId: patientProfileId,
            providerId: provider.id,
            startsAt,
            endsAt,
            address: input.address,
            notes: input.notes,
            status: atVisit ? "CONFIRMED" : "PENDING",
            holdExpiresAt: atVisit ? null : new Date(Date.now() + config.holdMinutes * 60_000),
            payment: { create: { amount: provider.hourlyRate * input.hours * 100, method: input.paymentMethod } },
          },
          include: { payment: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (err: any) {
    if (err?.code === "P2034") throw new HttpError(409, "That time was just taken. Please try again");
    throw err;
  }
}

/** Moves a confirmed booking to a new start time (same duration and price). Patients only, 24h+ before the visit. */
export async function rescheduleBooking(bookingId: string, userId: string, newStart: string) {
  await expireHolds();
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { patient: { select: { userId: true } }, provider: { select: { id: true, userId: true } } },
  });
  if (!booking || booking.patient.userId !== userId) throw new HttpError(404, "Booking not found");
  if (booking.status !== "CONFIRMED") throw new HttpError(400, "Only confirmed visits can be rescheduled");
  if (booking.startsAt.getTime() - Date.now() < 24 * 3_600_000) {
    throw new HttpError(400, "Visits can only be rescheduled up to 24 hours before they start");
  }

  const startsAt = new Date(newStart);
  assertLeadTime(startsAt);
  const endsAt = new Date(startsAt.getTime() + (booking.endsAt.getTime() - booking.startsAt.getTime()));
  if (startsAt.getTime() === booking.startsAt.getTime()) throw new HttpError(400, "Pick a different time");
  await assertInsideAvailability(booking.provider.id, startsAt, endsAt);

  try {
    const updated = await prisma.$transaction(
      async (tx) => {
        const clash = await tx.booking.findFirst({
          where: {
            id: { not: booking.id },
            providerId: booking.provider.id,
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
            ...activeBookingWhere(),
          },
          select: { id: true },
        });
        if (clash) throw new HttpError(409, "That time is already taken. Please choose another slot");
        return tx.booking.update({ where: { id: booking.id }, data: { startsAt, endsAt, reminderSentAt: null } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
    return { updated, providerUserId: booking.provider.userId };
  } catch (err: any) {
    if (err?.code === "P2034") throw new HttpError(409, "That time was just taken. Please try again");
    throw err;
  }
}

export async function getSlots(providerId: string, date: string) {
  if (!DATE_RE.test(date)) throw new HttpError(400, "Date must be YYYY-MM-DD");
  await expireHolds();

  const [y, m, d] = date.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const windows = await prisma.availability.findMany({
    where: { providerId, dayOfWeek: dow },
    orderBy: { startTime: "asc" },
  });
  const dayStart = localToUtc(date, 0);
  const dayEnd = localToUtc(date, 1440);
  const booked = await prisma.booking.findMany({
    where: { providerId, startsAt: { lt: dayEnd }, endsAt: { gt: dayStart }, ...activeBookingWhere() },
    select: { startsAt: true, endsAt: true },
  });

  const earliest = Date.now() + 3_600_000;
  const slots: { startsAt: string; label: string; available: boolean }[] = [];
  for (const w of windows) {
    for (let t = hhmmToMin(w.startTime); t + 60 <= hhmmToMin(w.endTime); t += 60) {
      const st = localToUtc(date, t);
      const en = localToUtc(date, t + 60);
      const taken = booked.some((b) => b.startsAt < en && b.endsAt > st);
      slots.push({ startsAt: st.toISOString(), label: minToHhmm(t), available: st.getTime() >= earliest && !taken });
    }
  }
  return slots;
}
