import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { config } from "../config";
import { asyncHandler } from "../utils";
import { sendMail } from "../services/notify";
import { phoneSchema } from "../validation";

const router = Router();

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema,
  email: z.string().trim().email().max(120).optional().or(z.literal("")),
  topic: z.enum(["Home nursing", "Doctor consultation", "Healthcare consultancy", "Something else"]),
  message: z.string().trim().min(10, "Please tell us a little more (at least 10 characters)").max(1500),
  website: z.string().optional(), // honeypot: real visitors never fill this in
});

/** Public enquiry form on the website. Stored in the database and emailed to CONTACT_EMAIL if set. */
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const d = schema.parse(req.body);
    if (d.website) return res.status(201).json({ ok: true }); // silently drop bots

    await prisma.contactMessage.create({
      data: { name: d.name, phone: d.phone, email: d.email || null, topic: d.topic, message: d.message },
    });
    if (config.contactEmail) {
      await sendMail(
        config.contactEmail,
        `New enquiry: ${d.topic}`,
        `From: ${d.name}\nPhone: ${d.phone}\nEmail: ${d.email || "not given"}\n\n${d.message}`
      );
    }
    res.status(201).json({ ok: true });
  })
);

export default router;
