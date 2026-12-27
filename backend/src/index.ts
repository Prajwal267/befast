import express, { ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { ZodError } from "zod";
import { config } from "./config";
import { HttpError } from "./utils";
import authRoutes from "./routes/auth";
import meRoutes from "./routes/me";
import providerRoutes from "./routes/providers";
import bookingRoutes from "./routes/bookings";
import paymentRoutes, { razorpayWebhook } from "./routes/payments";
import reviewRoutes from "./routes/reviews";
import messageRoutes from "./routes/messages";
import notificationRoutes from "./routes/notifications";
import adminRoutes from "./routes/admin";
import favoriteRoutes from "./routes/favorites";
import statsRoutes from "./routes/stats";
import contactRoutes from "./routes/contact";
import otpRoutes from "./routes/otp";
import { startReminders } from "./services/reminders";

const app = express();
app.set("trust proxy", 1); // running behind Render/Railway/Nginx
app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || config.frontendUrls.includes(origin)),
  })
);

// Razorpay webhook needs the raw body for signature verification, so it is mounted before express.json()
app.post("/api/payments/webhook", express.raw({ type: "application/json" }), razorpayWebhook);

app.use(express.json({ limit: "100kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, max: 300, standardHeaders: true, legacyHeaders: false }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60_000, max: 30, standardHeaders: true, legacyHeaders: false }), authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/providers", providerRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/otp", rateLimit({ windowMs: 15 * 60_000, max: 20, standardHeaders: true, legacyHeaders: false }), otpRoutes);
app.use("/api/contact", rateLimit({ windowMs: 60 * 60_000, max: 10, standardHeaders: true, legacyHeaders: false }), contactRoutes);
app.use("/api/stats", statsRoutes);

app.get("/api/config", (_req, res) => res.json({ payAtVisit: config.payAtVisit, razorpayEnabled: !!config.razorpay.keyId, emailOtpRequired: config.requireOtp }));
app.get("/health", (_req, res) => res.json({ ok: true }));
app.use((_req, res) => res.status(404).json({ error: "Not found" }));

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return res.status(400).json({ error: first ? `${first.path.join(".")}: ${first.message}` : "Invalid input" });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our side. Please try again" });
};
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Befast API listening on :${config.port}`);
  startReminders();
});
