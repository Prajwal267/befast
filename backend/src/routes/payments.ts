import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { config } from "../config";
import { asyncHandler, HttpError } from "../utils";
import { requireAuth, requireRole } from "../middleware/auth";
import { markPaid, requireRazorpay, verifyCheckoutSignature, verifyWebhookSignature } from "../services/razorpay";

const router = Router();

/** Creates (or reuses) a Razorpay order for an unpaid booking. Amount comes from the DB, never the client. */
router.post(
  "/order/:bookingId",
  requireAuth,
  requireRole("PATIENT"),
  asyncHandler(async (req, res) => {
    const rz = requireRazorpay();
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.bookingId },
      include: { payment: true, patient: { select: { userId: true } } },
    });
    if (!booking || booking.patient.userId !== req.user!.id || !booking.payment) {
      throw new HttpError(404, "Booking not found");
    }
    if (booking.status !== "PENDING" || booking.payment.status !== "UNPAID") {
      throw new HttpError(400, "This booking doesn't need payment");
    }
    if (!booking.holdExpiresAt || booking.holdExpiresAt < new Date()) {
      throw new HttpError(410, "Your slot hold expired. Please book again");
    }

    let orderId = booking.payment.razorpayOrderId;
    if (!orderId) {
            if (booking.payment.amount < 100) throw new HttpError(400, "Amount is below the minimum of ₹1");
      let order;
      try {
        order = await rz.orders.create({
          amount: booking.payment.amount,
          currency: booking.payment.currency,
          receipt: booking.id.slice(0, 40),
          notes: { bookingId: booking.id },
        });
      } catch (err: any) {
        console.error("Razorpay order creation failed", err?.statusCode, err?.error ?? err);
        if (err?.statusCode === 401) {
          throw new HttpError(502, "Online payment isn't configured correctly yet. Please pay at the visit or contact us");
        }
        throw new HttpError(502, "The payment provider couldn't start this payment. Please try again in a moment");
      }
      orderId = order.id;
      await prisma.payment.update({ where: { id: booking.payment.id }, data: { razorpayOrderId: orderId } });
    }
    res.json({
      keyId: config.razorpay.keyId,
      orderId,
      amount: booking.payment.amount,
      currency: booking.payment.currency,
      bookingId: booking.id,
    });
  })
);

const verifySchema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

/** Called by the browser after checkout succeeds. The signature proves Razorpay (not the user) vouches for it. */
router.post(
  "/verify",
  requireAuth,
  requireRole("PATIENT"),
  asyncHandler(async (req, res) => {
    const d = verifySchema.parse(req.body);
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: d.razorpay_order_id },
      include: { booking: { include: { patient: { select: { userId: true } } } } },
    });
    if (!payment || payment.booking.patient.userId !== req.user!.id) throw new HttpError(404, "Payment not found");
    if (!verifyCheckoutSignature(d.razorpay_order_id, d.razorpay_payment_id, d.razorpay_signature)) {
      throw new HttpError(400, "Payment verification failed");
    }
    res.json(await markPaid(d.razorpay_order_id, d.razorpay_payment_id));
  })
);

/** Razorpay -> server webhook (backup for when the browser closes before /verify). Mounted with a raw body parser. */
export async function razorpayWebhook(req: Request, res: Response) {
  const signature = req.headers["x-razorpay-signature"];
  if (typeof signature !== "string" || !verifyWebhookSignature(req.body as Buffer, signature)) {
    return res.status(400).send("Invalid signature");
  }
  try {
    const event = JSON.parse((req.body as Buffer).toString("utf8"));
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) await markPaid(entity.order_id, entity.id);
    }
    res.json({ received: true });
  } catch (err) {
    console.error("Webhook processing failed", err);
    res.status(500).send("Error");
  }
}

export default router;
