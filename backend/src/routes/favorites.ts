import { Router } from "express";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../utils";
import { requireAuth, requireRole } from "../middleware/auth";
import { publicSelect } from "./providers";

const router = Router();
router.use(requireAuth, requireRole("PATIENT"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const rows = await prisma.favorite.findMany({
      where: { userId: req.user!.id, provider: { verified: true } },
      orderBy: { createdAt: "desc" },
      include: { provider: { select: publicSelect } },
    });
    res.json(rows.map((r) => r.provider));
  })
);

router.post(
  "/:providerId",
  asyncHandler(async (req, res) => {
    const provider = await prisma.providerProfile.findFirst({ where: { id: req.params.providerId, verified: true }, select: { id: true } });
    if (!provider) throw new HttpError(404, "Professional not found");
    const userId = req.user!.id;
    await prisma.favorite.upsert({
      where: { userId_providerId: { userId, providerId: provider.id } },
      create: { userId, providerId: provider.id },
      update: {},
    });
    res.status(201).json({ ok: true });
  })
);

router.delete(
  "/:providerId",
  asyncHandler(async (req, res) => {
    await prisma.favorite.deleteMany({ where: { userId: req.user!.id, providerId: req.params.providerId } });
    res.json({ ok: true });
  })
);

export default router;
