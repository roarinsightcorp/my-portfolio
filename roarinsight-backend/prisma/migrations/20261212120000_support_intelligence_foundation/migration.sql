CREATE TABLE "BusinessAccount" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "BusinessAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BusinessAccount_slug_key" ON "BusinessAccount"("slug");
CREATE TABLE "SupportWorkspace" (
  "id" TEXT NOT NULL, "businessId" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL,
  "publicId" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportWorkspace_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportWorkspace_slug_key" ON "SupportWorkspace"("slug");
CREATE UNIQUE INDEX "SupportWorkspace_publicId_key" ON "SupportWorkspace"("publicId");
CREATE INDEX "SupportWorkspace_businessId_idx" ON "SupportWorkspace"("businessId");
ALTER TABLE "SupportWorkspace" ADD CONSTRAINT "SupportWorkspace_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "BusinessAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "WorkspaceMembership" (
  "workspaceId" TEXT NOT NULL, "userId" TEXT NOT NULL, "role" TEXT NOT NULL DEFAULT 'OWNER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkspaceMembership_pkey" PRIMARY KEY ("workspaceId", "userId")
);
CREATE INDEX "WorkspaceMembership_userId_idx" ON "WorkspaceMembership"("userId");
ALTER TABLE "WorkspaceMembership" ADD CONSTRAINT "WorkspaceMembership_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkspaceMembership" ADD CONSTRAINT "WorkspaceMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportChatbotConfig" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "displayName" TEXT NOT NULL DEFAULT 'Support assistant',
  "welcomeText" TEXT NOT NULL DEFAULT 'Hello! How can we help?', "primaryColor" TEXT NOT NULL DEFAULT '#2563eb',
  "systemInstructions" TEXT, "allowedDomains" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupportChatbotConfig_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportChatbotConfig_workspaceId_key" ON "SupportChatbotConfig"("workspaceId");
ALTER TABLE "SupportChatbotConfig" ADD CONSTRAINT "SupportChatbotConfig_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportConversation" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "source" TEXT NOT NULL DEFAULT 'WEBSITE_CHAT',
  "visitorId" TEXT, "status" TEXT NOT NULL DEFAULT 'OPEN', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SupportConversation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SupportConversation_workspaceId_createdAt_idx" ON "SupportConversation"("workspaceId", "createdAt");
ALTER TABLE "SupportConversation" ADD CONSTRAINT "SupportConversation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportMessage" (
  "id" TEXT NOT NULL, "conversationId" TEXT NOT NULL, "role" TEXT NOT NULL, "content" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SupportMessage_conversationId_createdAt_idx" ON "SupportMessage"("conversationId", "createdAt");
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "SupportConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportRequest" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "source" TEXT NOT NULL DEFAULT 'CONTACT_FORM',
  "name" TEXT NOT NULL, "email" TEXT NOT NULL, "subject" TEXT NOT NULL, "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'NEW', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SupportRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SupportRequest_workspaceId_createdAt_idx" ON "SupportRequest"("workspaceId", "createdAt");
ALTER TABLE "SupportRequest" ADD CONSTRAINT "SupportRequest_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportFaq" (
  "id" TEXT NOT NULL, "workspaceId" TEXT NOT NULL, "question" TEXT NOT NULL, "answer" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT', "category" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SupportFaq_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SupportFaq_workspaceId_status_idx" ON "SupportFaq"("workspaceId", "status");
ALTER TABLE "SupportFaq" ADD CONSTRAINT "SupportFaq_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE TABLE "SupportAiUsage" (
  "id" TEXT NOT NULL, "workspaceId" TEXT, "requestId" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'GEMINI', "model" TEXT NOT NULL, "inputTokens" INTEGER NOT NULL DEFAULT 0,
  "outputTokens" INTEGER NOT NULL DEFAULT 0, "estimatedCostUsd" DECIMAL(12,8) NOT NULL DEFAULT 0,
  "operation" TEXT NOT NULL DEFAULT 'CHAT', "status" TEXT NOT NULL DEFAULT 'SUCCEEDED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SupportAiUsage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupportAiUsage_requestId_key" ON "SupportAiUsage"("requestId");
CREATE INDEX "SupportAiUsage_createdAt_idx" ON "SupportAiUsage"("createdAt");
CREATE INDEX "SupportAiUsage_workspaceId_createdAt_idx" ON "SupportAiUsage"("workspaceId", "createdAt");
ALTER TABLE "SupportAiUsage" ADD CONSTRAINT "SupportAiUsage_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "SupportWorkspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;
