CREATE TYPE "PaymentMethod" AS ENUM ('ONLINE', 'AT_VISIT');

ALTER TABLE "Payment" ADD COLUMN "method" "PaymentMethod" NOT NULL DEFAULT 'ONLINE';
ALTER TABLE "Payment" ADD COLUMN "collectedVia" TEXT;
