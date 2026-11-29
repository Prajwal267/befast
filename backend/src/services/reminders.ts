import { prisma } from "../db";
import { notify } from "./notify";

const fmt = (d: Date) =>
  d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Every 15 minutes: remind both sides about confirmed visits starting within 24 hours (once per visit). */
export function startReminders() {
  const run = async () => {
    try {
      const due = await prisma.booking.findMany({
        where: { status: "CONFIRMED", reminderSentAt: null, startsAt: { gt: new Date(), lte: new Date(Date.now() + 24 * 3_600_000) } },
        include: { patient: { select: { userId: true } }, provider: { select: { userId: true } } },
        take: 100,
      });
      for (const b of due) {
        await prisma.booking.update({ where: { id: b.id }, data: { reminderSentAt: new Date() } });
        await notify(b.patient.userId, "Visit reminder", `Your home visit is coming up on ${fmt(b.startsAt)}.`);
        await notify(b.provider.userId, "Visit reminder", `You have a home visit on ${fmt(b.startsAt)}.`);
      }
    } catch (err) {
      console.error("reminder job failed", err);
    }
  };
  run();
  setInterval(run, 15 * 60_000);
}
