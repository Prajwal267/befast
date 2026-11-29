import { Router } from "express";
import { prisma } from "../db";
import { asyncHandler } from "../utils";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const uid = req.user!.id;
    const [items, unread, unreadMessages] = await Promise.all([
      prisma.notification.findMany({ where: { userId: uid }, orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.notification.count({ where: { userId: uid, readAt: null } }),
      prisma.message.count({ where: { receiverId: uid, readAt: null } }),
    ]);
    res.json({ items, unread, unreadMessages });
  })
);

router.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({ where: { userId: req.user!.id, readAt: null }, data: { readAt: new Date() } });
    res.json({ ok: true });
  })
);

export default router;
