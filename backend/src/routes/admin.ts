import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler } from "../utils";
import { requireAuth, requireRole } from "../middleware/auth";
import { notify } from "../services/notify";

const router = Router();
router.use(requireAuth, requireRole("ADMIN"));

router.get(
  "/providers",
  asyncHandler(async (req, res) => {
    const verified = req.query.verified === "true";
    const items = await prisma.providerProfile.findMany({
      where: { verified },
      include: { user: { select: { id: true, name: true, email: true, phone: true, role: true } } },
      orderBy: { user: { createdAt: "desc" } },
      take: 100,
    });
    res.json(items);
  })
);

router.post(
  "/providers/:id/verify",
  asyncHandler(async (req, res) => {
    const { verified } = z.object({ verified: z.boolean() }).parse(req.body);
    const p = await prisma.providerProfile.update({ where: { id: req.params.id }, data: { verified } });
    await notify(
      p.userId,
      verified ? "Profile verified" : "Profile unverified",
      verified
        ? "Your credentials were verified. Patients can now find and book you."
        : "Your profile is no longer listed. Please contact support."
    );
    res.json({ ok: true });
  })
);

router.get(
  "/contact",
  asyncHandler(async (_req, res) => {
    res.json(await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 }));
  })
);

router.post(
  "/contact/:id/handled",
  asyncHandler(async (req, res) => {
    const { handled } = z.object({ handled: z.boolean() }).parse(req.body);
    await prisma.contactMessage.update({ where: { id: req.params.id }, data: { handledAt: handled ? new Date() : null } });
    res.json({ ok: true });
  })
);

export default router;
