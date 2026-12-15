ALTER TABLE "SupportAiUsage"
  ADD COLUMN "actualProviderCostUsd" DECIMAL(12,8),
  ADD COLUMN "exchangeRateNgnPerUsd" DECIMAL(12,4),
  ADD COLUMN "creditsReserved" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "creditsCharged" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "cachedTokens" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "conversationId" TEXT;
ALTER TABLE "SupportSubscriptionPlan"
  ADD COLUMN "maxWorkspaces" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "features" JSONB,
  ADD COLUMN "customPrice" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "SupportWorkspaceSubscription" ADD COLUMN "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "SupportCreditReservation"
  ADD COLUMN "subscriptionCredits" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "purchasedCredits" INTEGER NOT NULL DEFAULT 0;
CREATE TABLE "SupportSubscriptionPayment" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "planId" TEXT NOT NULL, "reference" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING', "amountNgn" INTEGER NOT NULL, "checkoutUrl" TEXT,
  "periodStart" TIMESTAMP(3) NOT NULL, "periodEnd" TIMESTAMP(3) NOT NULL, "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportSubscriptionPayment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportSubscriptionPayment_reference_key" ON "SupportSubscriptionPayment"("reference");
CREATE INDEX "SupportSubscriptionPayment_workspaceId_createdAt_idx" ON "SupportSubscriptionPayment"("workspaceId","createdAt");
CREATE INDEX "SupportSubscriptionPayment_status_createdAt_idx" ON "SupportSubscriptionPayment"("status","createdAt");
ALTER TABLE "SupportSubscriptionPayment" ADD CONSTRAINT "SupportSubscriptionPayment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupportSubscriptionPayment" ADD CONSTRAINT "SupportSubscriptionPayment_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SupportSubscriptionPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "SupportBillingSettings" (
  "id" TEXT NOT NULL DEFAULT 'default', "creditsPerUsd" INTEGER NOT NULL DEFAULT 10000,
  "usdNgnExchangeRate" DECIMAL(12,4) NOT NULL DEFAULT 1600,
  "targetCoverageMultiplier" DECIMAL(8,4) NOT NULL DEFAULT 3.125,
  "active" BOOLEAN NOT NULL DEFAULT false, "activationApprovedAt" TIMESTAMP(3),
  "activationApprovedBy" TEXT, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportBillingSettings_pkey" PRIMARY KEY ("id")
);
INSERT INTO "SupportBillingSettings" ("id","creditsPerUsd","usdNgnExchangeRate","targetCoverageMultiplier","active","updatedAt")
VALUES ('default',10000,1600,3.125,false,CURRENT_TIMESTAMP);

INSERT INTO "SupportSubscriptionPlan" ("id","code","name","description","monthlyPriceNgn","monthlyIncludedCredits","seatLimit","maxWorkspaces","features","customPrice","active","createdAt","updatedAt") VALUES
('support-plan-starter','STARTER','Starter','Draft commercial plan',9900,20000,2,1,'{"chatbot":true,"contactForm":true,"faq":true,"basicAnalytics":true,"csvExports":false,"prioritySupport":false}'::jsonb,false,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-plan-growth','GROWTH','Growth','Draft commercial plan',24900,60000,5,3,'{"chatbot":true,"contactForm":true,"faq":true,"advancedAnalytics":true,"csvExports":true,"prioritySupport":true}'::jsonb,false,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-plan-professional','PROFESSIONAL','Professional','Draft commercial plan',59900,180000,10,10,'{"chatbot":true,"contactForm":true,"faq":true,"advancedAnalytics":true,"csvExports":true,"advancedUsageMonitoring":true,"prioritySupport":true}'::jsonb,false,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-plan-enterprise','ENTERPRISE','Enterprise','Custom quotation required',0,0,1,1,'{"customIntegrations":true,"dedicatedDeployment":true,"customSupport":true}'::jsonb,true,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "SupportCreditPackage" ("id","code","name","credits","priceNgn","active","createdAt","updatedAt") VALUES
('support-pack-mini','MINI','Mini Top-up',4000,2500,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-pack-basic','BASIC','Basic Top-up',9000,5000,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-pack-standard','STANDARD','Standard Top-up',19000,10000,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-pack-business','BUSINESS','Business Top-up',50000,25000,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-pack-premium','PREMIUM','Premium Top-up',105000,50000,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
('support-pack-enterprise','ENTERPRISE','Enterprise Top-up',220000,100000,false,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
