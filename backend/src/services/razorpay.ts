import Razorpay from "razorpay";
import crypto from "crypto";
import { config } from "../config";
import { prisma } from "../db";
import { HttpError } from "../utils";
import { notify } from "./notify";

export const razorpay = config.razorpay.keyId
  ? new Razorpay({ key_id: config.razorpay.keyId, key_secret: config.razorpay.keySecret })
  : null;

export function requireRazorpay(): Razorpay {
  if (!razorpay) throw new HttpError(503, "Payments are not configured yet");
  return razorpay;
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = crypto
    .createHmac("sha256", config.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return safeEqual(expected, signature);
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  if (!config.razorpay.webhookSecret) return false;
  const expected = crypto.createHmac("sha256", config.razorpay.webhookSecret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

export async function refundPayment(razorpayPaymentId: string, amountPaise: number) {
  const rz = requireRazorpay();
  return rz.payments.refund(razorpayPaymentId, { amount: amountPaise });
}

/**
 * Idempotently marks an order as paid and confirms the booking.
 * If the slot was lost while the customer was paying (hold expired and someone else booked it),
 * the payment is refunded automatically instead.
 */
export async function markPaid(orderId: string, paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId: orderId },
    include: {
      booking: {
        include: {
          patient: { select: { userId: true } },
          provider: { select: { userId: true } },
        },
      },
    },
  });
  if (!payment) return null;
  if (payment.status === "PAID" || payment.status === "REFUNDED") {
    return { status: payment.status, bookingId: payment.bookingId };
  }

  const b = payment.booking;
  const clash = await prisma.booking.findFirst({
    where: {
      id: { not: b.id },
      providerId: b.providerId,
      status: "CONFIRMED",
      startsAt: { lt: b.endsAt },
      endsAt: { gt: b.startsAt },
    },
    select: { id: true },
  });

  if (b.status === "CANCELLED" || clash) {
    try {
      await refundPayment(paymentId, payment.amount);
    } catch (err) {
      console.error("Automatic refund failed, needs manual action", { orderId, paymentId, err });
    }
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "REFUNDED", razorpayPaymentId: paymentId },
    });
    await prisma.booking.update({ where: { id: b.id }, data: { status: "CANCELLED", holdExpiresAt: null } });
    await notify(
      b.patient.userId,
      "Payment refunded",
      "That time slot was no longer available, so your payment is being refunded. Please pick another time."
    );
    return { status: "REFUNDED" as const, bookingId: b.id };
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "PAID", razorpayPaymentId: paymentId },
  });
  await prisma.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", holdExpiresAt: null } });
  await notify(b.patient.userId, "Booking confirmed", "Your payment was received and your home visit is confirmed.");
  await notify(b.provider.userId, "New booking", "You have a new confirmed home visit. Check your dashboard for details.");
  return { status: "PAID" as const, bookingId: b.id };
}
