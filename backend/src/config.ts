import "dotenv/config";

function need(key: string): string {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required environment variable: ${key}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: need("JWT_SECRET"),
  frontendUrls: (process.env.FRONTEND_URL ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean),
  tzOffsetMin: Number(process.env.TZ_OFFSET_MIN ?? 330), // IST
  holdMinutes: Number(process.env.BOOKING_HOLD_MINUTES ?? 15),
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID ?? "",
    keySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  },
  smtp: {
    host: process.env.SMTP_HOST ?? "",
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
  },
  payAtVisit: process.env.PAY_AT_VISIT !== "false", // set PAY_AT_VISIT=false to switch it off
  maxAtVisitOpen: Number(process.env.MAX_AT_VISIT_OPEN ?? 2), // unpaid pay-at-visit bookings allowed per patient
  requireOtp: process.env.REQUIRE_EMAIL_OTP === "true", // set REQUIRE_EMAIL_OTP=true once email sending works
  brevoApiKey: process.env.BREVO_API_KEY ?? "", // email over HTTPS (works on Render free plan)
  contactEmail: process.env.CONTACT_EMAIL ?? "",
  mailFrom: process.env.MAIL_FROM ?? "Befast <no-reply@befast.local>",
};

if (config.jwtSecret.length < 32 && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET must be at least 32 characters in production");
}
