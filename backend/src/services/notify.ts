import nodemailer from "nodemailer";
import { config } from "../config";
import { prisma } from "../db";
import { HttpError } from "../utils";

const transport = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null;

/**
 * Sends one email. Preference order:
 *  1. Brevo's HTTPS API (BREVO_API_KEY). Works on Render's free plan, which blocks SMTP ports.
 *  2. SMTP (SMTP_HOST...). Needs a paid Render plan or another host.
 *  3. No provider configured: log the email to the console (development only).
 */
async function deliver(to: string, subject: string, text: string) {
  if (config.brevoApiKey) {
    const m = /<([^>]+)>/.exec(config.mailFrom);
    const email = (m ? m[1] : config.mailFrom).trim();
    const name = m ? config.mailFrom.replace(m[0], "").trim() || "BEFAST Healthcare" : "BEFAST Healthcare";
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": config.brevoApiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: { name, email }, to: [{ email: to }], subject, textContent: text }),
    });
    if (!res.ok) throw new Error(`Brevo API ${res.status}: ${await res.text()}`);
    return;
  }
  if (transport) {
    await transport.sendMail({ from: config.mailFrom, to, subject, text });
    return;
  }
  console.log(`[mail -> ${to}] ${subject}\n${text}`);
}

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
    await deliver(user.email, `BEFAST: ${type}`, `Hi ${user.name},\n\n${body}\n\nOpen BEFAST to see the details.`);
  } catch (err) {
    console.error("notify failed", err);
  }
}

/** Sends a plain email and never throws (used where the email is a nice-to-have). */
export async function sendMail(to: string, subject: string, text: string) {
  try {
    await deliver(to, subject, text);
  } catch (err) {
    console.error("sendMail failed", err);
  }
}

/** Sends a plain email and fails loudly (used for verification codes, which are useless if they never arrive). */
export async function sendMailStrict(to: string, subject: string, text: string) {
  try {
    await deliver(to, subject, text);
  } catch (err) {
    console.error("sendMailStrict failed", err);
    throw new HttpError(502, "We couldn't send the email right now. Please try again in a moment");
  }
}
