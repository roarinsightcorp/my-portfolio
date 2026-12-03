ALTER TABLE "Invoice"
ADD COLUMN "paymentTokenHash" TEXT,
ADD COLUMN "paymentTokenExpiresAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Invoice_paymentTokenHash_key"
ON "Invoice"("paymentTokenHash");
