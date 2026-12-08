ALTER TABLE "Invoice"
ADD COLUMN "installmentMonths" INTEGER,
ADD COLUMN "installmentStartedAt" TIMESTAMP(3);
