CREATE TABLE "SupportSubscriptionPlan" (
  "id" TEXT NOT NULL, "code" TEXT NOT NULL, "name" TEXT NOT NULL, "description" TEXT,
  "monthlyPriceNgn" INTEGER NOT NULL DEFAULT 0, "monthlyIncludedCredits" INTEGER NOT NULL DEFAULT 0,
  "seatLimit" INTEGER NOT NULL DEFAULT 1, "active" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportSubscriptionPlan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportSubscriptionPlan_code_key" ON "SupportSubscriptionPlan"("code");
CREATE TABLE "SupportWorkspaceSubscription" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "planId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'TRIAL', "currentPeriodStart" TIMESTAMP(3), "currentPeriodEnd" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportWorkspaceSubscription_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportWorkspaceSubscription_workspaceId_key" ON "SupportWorkspaceSubscription"("workspaceId");
CREATE INDEX "SupportWorkspaceSubscription_planId_status_idx" ON "SupportWorkspaceSubscription"("planId","status");
ALTER TABLE "SupportWorkspaceSubscription" ADD CONSTRAINT "SupportWorkspaceSubscription_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportWorkspaceSubscription" ADD CONSTRAINT "SupportWorkspaceSubscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SupportSubscriptionPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "SupportCreditPackage" (
  "id" TEXT NOT NULL, "code" TEXT NOT NULL, "name" TEXT NOT NULL, "credits" INTEGER NOT NULL,
  "priceNgn" INTEGER NOT NULL, "active" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportCreditPackage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportCreditPackage_code_key" ON "SupportCreditPackage"("code");
CREATE TABLE "SupportCreditWallet" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportCreditWallet_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportCreditWallet_workspaceId_key" ON "SupportCreditWallet"("workspaceId");
ALTER TABLE "SupportCreditWallet" ADD CONSTRAINT "SupportCreditWallet_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportCreditLedgerEntry" (
  "id" TEXT NOT NULL, "walletId" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "bucket" TEXT NOT NULL,
  "kind" TEXT NOT NULL, "amount" INTEGER NOT NULL, "reference" TEXT, "idempotencyKey" TEXT NOT NULL,
  "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupportCreditLedgerEntry_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportCreditLedgerEntry_idempotencyKey_key" ON "SupportCreditLedgerEntry"("idempotencyKey");
CREATE INDEX "SupportCreditLedgerEntry_walletId_createdAt_idx" ON "SupportCreditLedgerEntry"("walletId","createdAt");
CREATE INDEX "SupportCreditLedgerEntry_workspaceId_bucket_createdAt_idx" ON "SupportCreditLedgerEntry"("workspaceId","bucket","createdAt");
ALTER TABLE "SupportCreditLedgerEntry" ADD CONSTRAINT "SupportCreditLedgerEntry_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "SupportCreditWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportCreditLedgerEntry" ADD CONSTRAINT "SupportCreditLedgerEntry_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportCreditReservation" (
  "id" TEXT NOT NULL, "walletId" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "requestId" TEXT NOT NULL,
  "credits" INTEGER NOT NULL, "status" TEXT NOT NULL DEFAULT 'RESERVED', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3), CONSTRAINT "SupportCreditReservation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportCreditReservation_requestId_key" ON "SupportCreditReservation"("requestId");
CREATE INDEX "SupportCreditReservation_walletId_status_idx" ON "SupportCreditReservation"("walletId","status");
CREATE INDEX "SupportCreditReservation_workspaceId_createdAt_idx" ON "SupportCreditReservation"("workspaceId","createdAt");
ALTER TABLE "SupportCreditReservation" ADD CONSTRAINT "SupportCreditReservation_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "SupportCreditWallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportCreditReservation" ADD CONSTRAINT "SupportCreditReservation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportCreditPurchase" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "packageId" TEXT NOT NULL, "reference" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING', "amountNgn" INTEGER NOT NULL, "credits" INTEGER NOT NULL,
  "checkoutUrl" TEXT, "provider" TEXT NOT NULL DEFAULT 'PAYSTACK', "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportCreditPurchase_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportCreditPurchase_reference_key" ON "SupportCreditPurchase"("reference");
CREATE INDEX "SupportCreditPurchase_workspaceId_createdAt_idx" ON "SupportCreditPurchase"("workspaceId","createdAt");
CREATE INDEX "SupportCreditPurchase_status_createdAt_idx" ON "SupportCreditPurchase"("status","createdAt");
ALTER TABLE "SupportCreditPurchase" ADD CONSTRAINT "SupportCreditPurchase_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportCreditPurchase" ADD CONSTRAINT "SupportCreditPurchase_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "SupportCreditPackage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "SupportPaymentEvent" (
  "id" TEXT NOT NULL, "provider" TEXT NOT NULL, "providerEventId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL, "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB, CONSTRAINT "SupportPaymentEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportPaymentEvent_providerEventId_key" ON "SupportPaymentEvent"("providerEventId");
