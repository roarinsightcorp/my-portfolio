ALTER TYPE "PaymentProvider" ADD VALUE IF NOT EXISTS 'PAYPAL';

CREATE TABLE "PaymentProviderSetting" (
    "id" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "encryptedCredentials" TEXT,
    "configuration" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PaymentProviderSetting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PaymentProviderSetting_provider_key"
ON "PaymentProviderSetting"("provider");

CREATE UNIQUE INDEX "PaymentProviderSetting_single_default_key"
ON "PaymentProviderSetting"("isDefault")
WHERE "isDefault" = true;
