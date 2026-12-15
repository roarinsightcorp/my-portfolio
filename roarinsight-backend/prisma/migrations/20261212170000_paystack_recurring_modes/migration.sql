ALTER TABLE "SupportSubscriptionPlan"
  ADD COLUMN "paystackTestPlanCode" TEXT,
  ADD COLUMN "paystackTestPlanAmount" INTEGER,
  ADD COLUMN "paystackLivePlanCode" TEXT,
  ADD COLUMN "paystackLivePlanAmount" INTEGER;
ALTER TABLE "SupportWorkspaceSubscription"
  ADD COLUMN "providerMode" TEXT NOT NULL DEFAULT 'TEST',
  ADD COLUMN "providerSubscriptionCode" TEXT,
  ADD COLUMN "providerEmailToken" TEXT;
CREATE UNIQUE INDEX "SupportWorkspaceSubscription_providerSubscriptionCode_key"
  ON "SupportWorkspaceSubscription"("providerSubscriptionCode");
ALTER TABLE "SupportCreditPurchase" ADD COLUMN "providerMode" TEXT NOT NULL DEFAULT 'TEST';
ALTER TABLE "SupportSubscriptionPayment" ADD COLUMN "providerMode" TEXT NOT NULL DEFAULT 'TEST';
ALTER TABLE "SupportSubscriptionPayment"
  ADD COLUMN "providerSubscriptionCode" TEXT,
  ADD COLUMN "providerEmailToken" TEXT;
