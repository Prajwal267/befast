# BEFAST Healthcare: home care booking platform

Patients find and book verified nurses and doctors for home visits. Professionals manage their own hours and rates. Payments run through Razorpay.

**Stack:** React + Vite + Tailwind (frontend), Node + Express + TypeScript + Prisma (backend), PostgreSQL, Razorpay, SMTP email.

```
befast/
  backend/    REST API, Prisma schema + migrations, seed script
  frontend/   React single-page app
  render.yaml          one-click backend + database on Render
  docker-compose.yml   local Postgres
  .github/workflows    CI (build + typecheck on every push / PR)
```

## Your website content

The home page is built from your original BEFAST site: same copy, services, testimonials, contact details, map, logo, images and WhatsApp button, now inside the booking platform. All wording lives in one file, `frontend/src/data/content.ts`; images are in `frontend/src/assets/images/`. Each service card links to a pre-filled search, and the Contact section has an enquiry form that saves to the database (Admin > Website enquiries) and emails `CONTACT_EMAIL` if set.

## What's included

- Separate sign-up and dashboards for patients, nurses, doctors, plus an admin who verifies professionals
- Search by type, specialty, city, available date, rating and price; sorting and pagination
- Weekly availability per professional; live one-hour slots; booking of 1 to 4 hours
- Double-booking protection (serializable transaction) and a 15-minute payment hold on a slot
- Pay online with Razorpay, or choose "pay cash or UPI at the visit" (switch off with `PAY_AT_VISIT=false`; limited to 2 open bookings per patient). Razorpay checkout with server-side signature verification, a webhook backup, automatic refund if a paid slot was lost, and cancellation refunds (full if 24h+ ahead or provider cancels, otherwise 50%)
- Reviews and ratings after completed visits
- Saved professionals (heart button), share links, rescheduling up to 24h ahead, "Add to calendar" (.ics) downloads
- Dashboard stats (visits, spending / earnings, rating), filter tabs, cancel dialog that previews your refund
- Form validation on both sides (Indian mobile numbers, password strength meter, inline errors), toasts, skeleton loaders, error boundary
- Forgot / reset password by email, change password, automatic 24-hour visit reminders (in-app + email)
- In-app messaging (only between people who share a booking) and notifications, with email via SMTP
- Security basics: bcrypt, JWT, role checks and ownership checks on every route, input validation (zod), rate limiting, helmet, CORS allow-list, hidden license numbers

## 1. Run it locally

Requirements: Node 20 or 22 LTS, and a PostgreSQL database. No Docker? Create a free database at neon.tech and paste its **direct** connection string into `DATABASE_URL` in `backend/.env` (the `.env` file must be saved; typing the variable in the terminal does nothing). Or install PostgreSQL locally.

```bash
# Database (skip if you use Neon or a local PostgreSQL)
docker compose up -d

# Backend
cd backend
cp .env.example .env          # then edit JWT_SECRET, DATABASE_URL and Razorpay test keys
npm install                   # also generates the Prisma client automatically
npx prisma migrate deploy     # applies the four included migrations
npm run seed                  # demo data (see below)
npm run dev                   # http://localhost:4000

# Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

Demo logins after seeding (password `Password@123`): `admin@befast.local`, `patient@befast.local`, `nurse1@befast.local`, `doctor1@befast.local`. **Never run the seed in production.**

Commit the `package-lock.json` files that `npm install` creates.

To test payments, create a free Razorpay account, copy the **test** Key ID and Secret from Dashboard > Settings > API Keys into `backend/.env`. Test card: 4111 1111 1111 1111, any future expiry, any CVV; UPI test ID: `success@razorpay`.

## 2. Deploy

### Step 1: Push to GitHub

```bash
git init && git add . && git commit -m "Befast"
git branch -M main
git remote add origin https://github.com/<you>/befast.git && git push -u origin main
```

### Step 2: Backend + database on Render

1. Render dashboard > **New > Blueprint** > pick your repo. It reads `render.yaml` and creates the API and a Postgres database.
2. When prompted, fill in the secrets: `FRONTEND_URL` (you'll know it after step 3; you can set a placeholder and edit later), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (any long random string you choose), and the SMTP values if you want email.
3. `JWT_SECRET` is generated automatically. Database migrations run on every start (`prisma migrate deploy`).
4. After deploy, check `https://<your-api>.onrender.com/health` returns `{"ok":true}`.
5. Create your admin: open the Render shell for the API and run `npx tsx prisma/seed.ts` **once only if you want demo data**, or better, register normally and promote yourself in the database:
   `UPDATE "User" SET role = 'ADMIN' WHERE email = 'you@example.com';`
   (Render dashboard > database > Connect > PSQL command.)

Note: Render's free plan sleeps after inactivity and the free Postgres expires after a limited period. Use a paid plan for real patients.

### Step 3: Frontend on Vercel

1. Vercel > **Add New Project** > import the repo, set **Root Directory** to `frontend`.
2. Add environment variable `VITE_API_URL` = `https://<your-api>.onrender.com/api`.
3. Deploy. `vercel.json` makes page refreshes work for client-side routes.
4. Go back to Render and set `FRONTEND_URL` to your Vercel URL (no trailing slash; comma-separate multiple origins). Redeploy the API.

### Step 4: Razorpay webhook and go-live

1. Razorpay Dashboard > Settings > Webhooks > Add: URL `https://<your-api>.onrender.com/api/payments/webhook`, secret = your `RAZORPAY_WEBHOOK_SECRET`, events `payment.captured` and `order.paid`.
2. Make sure **auto-capture** is on for payments (Settings > Payment Capture), otherwise payments stay "authorized" and refunds/webhooks won't behave as expected.
3. For real money, complete Razorpay KYC, then swap the test keys for **live** keys in Render.

### Continuous deployment

Both platforms deploy automatically on every push to `main`. GitHub Actions (`.github/workflows/ci.yml`) builds and type-checks both apps on every push and pull request. Turn on branch protection for `main` and require the CI check, so broken code can't deploy.

### Secrets

Real keys live only in Render and Vercel environment settings (and your local `.env`, which is git-ignored). If a secret is ever committed, rotate it immediately. Rotating `JWT_SECRET` signs everyone out.

## 3. Before you launch for real

- **Verify professionals properly.** The admin screen shows registration numbers; check each against the relevant council register (e.g. State Nursing Council, NMC/State Medical Council) before approving.
- **Legal:** add Terms, Privacy Policy, consent and a refund policy. In India, the Digital Personal Data Protection Act applies to health data; also consider Telemedicine/clinical-establishment rules and professional liability. Get legal review. This codebase is a starting point, not a compliance guarantee.
- **Emergencies:** the footer says to call 108; keep that prominent.
- **Reminders:** the 24-hour reminder job runs inside the API process, so it needs an always-on instance (Render's free plan sleeps and will miss reminders).
- **Security upgrades:** move the JWT from localStorage to an httpOnly cookie (needs same-site domains or SameSite=None;Secure), add refresh tokens, email verification, password reset, 2FA for professionals, audit logs for data access, and Sentry error monitoring.
- **Email/SMS:** the notify service sends email through SMTP (Resend, SendGrid, Amazon SES, Brevo all work). To add SMS, add a provider (e.g. MSG91 or Twilio) inside `backend/src/services/notify.ts`. Indian SMS requires DLT registration.
- **Scaling:** add Redis (rate limit store, caching), a job queue (BullMQ) for emails and reminders, WebSockets for chat instead of 5-second polling, PostGIS for distance-based search, read replicas, and database backups with point-in-time recovery.
- **Payouts:** this version collects money into your Razorpay account. Paying professionals out needs Razorpay Route (or manual payouts) and the related KYC.

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Me | `GET/PUT /api/me`, `PUT /api/me/availability` |
| Search | `GET /api/providers`, `GET /api/providers/:id`, `GET /api/providers/:id/slots?date=YYYY-MM-DD` |
| Bookings | `POST/GET /api/bookings`, `GET /api/bookings/:id`, `POST /api/bookings/:id/cancel`, `POST /api/bookings/:id/complete` |
| Payments | `POST /api/payments/order/:bookingId`, `POST /api/payments/verify`, `POST /api/payments/webhook` |
| Reviews | `POST /api/reviews` |
| Saved | `GET /api/favorites`, `POST/DELETE /api/favorites/:providerId` |
| Visits | `POST /api/bookings/:id/reschedule`, `GET /api/bookings/:id/calendar` |
| Account | `POST /api/me/password`, `POST /api/auth/forgot`, `POST /api/auth/reset` |
| Stats | `GET /api/stats` |
| Messages | `GET /api/messages/conversations`, `GET /api/messages/:userId`, `POST /api/messages` |
| Alerts | `GET /api/notifications`, `POST /api/notifications/read-all` |
| Admin | `GET /api/admin/providers`, `POST /api/admin/providers/:id/verify` |

Times are handled in IST by default (`TZ_OFFSET_MIN=330`). Change it if you serve another timezone.
