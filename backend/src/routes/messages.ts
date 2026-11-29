import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../utils";
import { requireAuth } from "../middleware/auth";
import { notify } from "../services/notify";

const router = Router();
router.use(requireAuth);

/** Patients and providers can only message each other once a booking exists between them (anti-spam). */
async function related(a: string, b: string): Promise<boolean> {
  const found = await prisma.booking.findFirst({
    where: {
      status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
      OR: [
        { patient: { userId: a }, provider: { userId: b } },
        { patient: { userId: b }, provider: { userId: a } },
      ],
    },
    select: { id: true },
  });
  return !!found;
}

router.get(
  "/conversations",
  asyncHandler(async (req, res) => {
    const uid = req.user!.id;
    const msgs = await prisma.message.findMany({
      where: { OR: [{ senderId: uid }, { receiverId: uid }] },
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        sender: { select: { id: true, name: true } },
        receiver: { select: { id: true, name: true } },
      },
    });
    const map = new Map<string, { user: { id: string; name: string }; last: { body: string; createdAt: Date }; unread: number }>();
    for (const m of msgs) {
      const other = m.senderId === uid ? m.receiver : m.sender;
      const c = map.get(other.id) ?? { user: other, last: { body: m.body, createdAt: m.createdAt }, unread: 0 };
      if (m.receiverId === uid && !m.readAt) c.unread++;
      map.set(other.id, c);
    }
    res.json([...map.values()]);
  })
);

router.get(
  "/:userId",
  asyncHandler(async (req, res) => {
    const uid = req.user!.id;
    const otherId = req.params.userId;
    const other = await prisma.user.findUnique({ where: { id: otherId }, select: { id: true, name: true, role: true } });
    if (!other) throw new HttpError(404, "User not found");
    const messages = await prisma.message.findMany({
      where: { OR: [{ senderId: uid, receiverId: otherId }, { senderId: otherId, receiverId: uid }] },
      orderBy: { createdAt: "asc" },
      take: 300,
    });
    await prisma.message.updateMany({
      where: { senderId: otherId, receiverId: uid, readAt: null },
      data: { readAt: new Date() },
    });
    res.json({ user: other, messages });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const d = z.object({ toUserId: z.string().min(1), body: z.string().trim().min(1).max(2000) }).parse(req.body);
    const uid = req.user!.id;
    if (d.toUserId === uid || !(await related(uid, d.toUserId))) {
      throw new HttpError(403, "You can message a professional once you have a booking with them");
    }
    const alreadyUnread = await prisma.message.count({
      where: { senderId: uid, receiverId: d.toUserId, readAt: null },
    });
    const msg = await prisma.message.create({ data: { senderId: uid, receiverId: d.toUserId, body: d.body } });
    // Email only for the first unread message, so a chat doesn't flood someone's inbox
    await notify(d.toUserId, "New message", "You have a new message on Befast.", alreadyUnread === 0);
    res.status(201).json(msg);
  })
);

export default router;
