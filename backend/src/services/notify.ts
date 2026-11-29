import nodemailer from "nodemailer";
import { config } from "../config";
import { prisma } from "../db";

const transport = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

/**
 * Stores an in-app notification and (optionally) emails the user.
 * Never include medical details in the body: emails are not a secure channel.
 */
export async function notify(userId: string, type: string, body: string, sendEmail = true) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return;
    await prisma.notification.create({ data: { userId, type, body } });
    if (!sendEmail) return;
    if (transport) {
      await transport.sendMail({
        from: config.mailFrom,
        to: user.email,
        subject: `Befast: ${type}`,
        text: `Hi ${user.name},\n\n${body}\n\nOpen Befast to see the details.`,
      });
    } else {
      console.log(`[notify -> ${user.email}] ${type}: ${body}`);
    }
  } catch (err) {
    console.error("notify failed", err);
  }
}

/** Sends a plain email (no in-app notification). Logs to the console when SMTP isn't configured. */
export async function sendMail(to: string, subject: string, text: string) {
  try {
    if (transport) await transport.sendMail({ from: config.mailFrom, to, subject, text });
    else console.log(`[mail -> ${to}] ${subject}\n${text}`);
  } catch (err) {
    console.error("sendMail failed", err);
  }
}
