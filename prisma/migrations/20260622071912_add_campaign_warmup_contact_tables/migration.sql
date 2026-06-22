-- CreateTable
CREATE TABLE "Contact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "linkedinUrl" TEXT,
    "headline" TEXT,
    "workEmail" TEXT,
    "enrichedEmail" TEXT,
    "homeEmail" TEXT,
    "primaryPhoneNumber" TEXT,
    "company" TEXT,
    "title" TEXT,
    "location" TEXT,
    "interaction" TEXT,
    "status" JSONB,
    "customData" JSONB,
    "avatarUrl" TEXT,
    "gmailCustomData" JSONB,
    "isImported" BOOLEAN NOT NULL DEFAULT false,
    "unipileProviderId" TEXT,
    "unipileChatId" TEXT,
    "linkedinConnectionStatus" TEXT NOT NULL DEFAULT 'not_connected',

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "folderId" TEXT,
    "scheduleId" TEXT,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "channelType" TEXT NOT NULL DEFAULT 'email',
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "scheduledAt" TIMESTAMP(3),
    "timezone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "archiveReason" TEXT,
    "sendInterval" INTEGER NOT NULL DEFAULT 5,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignFolder" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignSchedule" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "workingDays" INTEGER[],
    "startTime" TEXT NOT NULL DEFAULT '09:00:00',
    "endTime" TEXT NOT NULL DEFAULT '17:00:00',
    "sendInterval" INTEGER NOT NULL DEFAULT 20,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignStepType" (
    "id" TEXT NOT NULL,
    "typeName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "fieldsSchema" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignStepType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignStep" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "stepTypeId" TEXT NOT NULL,
    "stepOrder" INTEGER NOT NULL,
    "delayTime" INTEGER NOT NULL DEFAULT 0,
    "delayUnit" TEXT NOT NULL DEFAULT 'days',
    "configData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "parentStepId" TEXT,
    "branch" TEXT NOT NULL DEFAULT 'main',

    CONSTRAINT "CampaignStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignContact" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignContactProgress" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "campaignContactId" TEXT NOT NULL,
    "campaignStepId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "scheduledAt" TIMESTAMP(3),
    "executedAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "openCount" INTEGER NOT NULL DEFAULT 0,
    "clickedAt" TIMESTAMP(3),
    "clickCount" INTEGER NOT NULL DEFAULT 0,
    "repliedAt" TIMESTAMP(3),
    "bouncedAt" TIMESTAMP(3),
    "bounceType" TEXT,
    "unsubscribedAt" TIMESTAMP(3),
    "errorLog" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "callStatus" TEXT,
    "callNotes" TEXT,
    "messageId" TEXT,
    "threadId" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CampaignContactProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignTag" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignTagMapping" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "CampaignTagMapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmupAccount" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userEmailAccountId" TEXT,
    "email" TEXT NOT NULL,
    "displayName" TEXT,
    "isInternalSeed" BOOLEAN NOT NULL DEFAULT false,
    "mailgunDomain" TEXT,
    "mailgunApiKeyEncrypted" TEXT,
    "warmupEnabled" BOOLEAN NOT NULL DEFAULT false,
    "warmupStage" INTEGER NOT NULL DEFAULT 1,
    "initialTarget" INTEGER NOT NULL DEFAULT 2,
    "maxDailyLimit" INTEGER NOT NULL DEFAULT 40,
    "rampUpIncrement" INTEGER NOT NULL DEFAULT 2,
    "warmupStartedAt" TIMESTAMP(3),
    "warmupPausedUntil" TIMESTAMP(3),
    "lastActivityAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "deletedReason" TEXT,
    "encryptionKeyId" TEXT NOT NULL,

    CONSTRAINT "WarmupAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmupThread" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "trackingId" TEXT NOT NULL,
    "initiatorAccountId" TEXT NOT NULL,
    "responderAccountId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "replyCount" INTEGER NOT NULL DEFAULT 0,
    "maxReplies" INTEGER NOT NULL DEFAULT 3,
    "lastMessageAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WarmupThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WarmupDailyLog" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "senderAccountId" TEXT NOT NULL,
    "recipientAccountId" TEXT NOT NULL,
    "warmupThreadId" TEXT,
    "mailgunMessageId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "isSpam" BOOLEAN NOT NULL DEFAULT false,
    "sentAt" TIMESTAMP(3) NOT NULL,
    "repliedAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "logDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "landingCategory" TEXT,

    CONSTRAINT "WarmupDailyLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignAuditLog" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,
    "event" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "payload" JSONB,
    "errorMessage" TEXT,

    CONSTRAINT "CampaignAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Contact_workspaceId_idx" ON "Contact"("workspaceId");

-- CreateIndex
CREATE INDEX "Contact_userId_idx" ON "Contact"("userId");

-- CreateIndex
CREATE INDEX "Contact_linkedinUrl_idx" ON "Contact"("linkedinUrl");

-- CreateIndex
CREATE INDEX "Contact_workEmail_idx" ON "Contact"("workEmail");

-- CreateIndex
CREATE INDEX "Campaign_workspaceId_idx" ON "Campaign"("workspaceId");

-- CreateIndex
CREATE INDEX "Campaign_userId_idx" ON "Campaign"("userId");

-- CreateIndex
CREATE INDEX "Campaign_folderId_idx" ON "Campaign"("folderId");

-- CreateIndex
CREATE INDEX "Campaign_scheduleId_idx" ON "Campaign"("scheduleId");

-- CreateIndex
CREATE INDEX "CampaignFolder_workspaceId_idx" ON "CampaignFolder"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignFolder_userId_idx" ON "CampaignFolder"("userId");

-- CreateIndex
CREATE INDEX "CampaignSchedule_workspaceId_idx" ON "CampaignSchedule"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignSchedule_userId_idx" ON "CampaignSchedule"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignStepType_typeName_key" ON "CampaignStepType"("typeName");

-- CreateIndex
CREATE INDEX "CampaignStep_campaignId_idx" ON "CampaignStep"("campaignId");

-- CreateIndex
CREATE INDEX "CampaignStep_stepTypeId_idx" ON "CampaignStep"("stepTypeId");

-- CreateIndex
CREATE INDEX "CampaignStep_parentStepId_idx" ON "CampaignStep"("parentStepId");

-- CreateIndex
CREATE INDEX "CampaignContact_workspaceId_idx" ON "CampaignContact"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignContact_campaignId_idx" ON "CampaignContact"("campaignId");

-- CreateIndex
CREATE INDEX "CampaignContact_contactId_idx" ON "CampaignContact"("contactId");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_workspaceId_idx" ON "CampaignContactProgress"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_campaignContactId_idx" ON "CampaignContactProgress"("campaignContactId");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_campaignStepId_idx" ON "CampaignContactProgress"("campaignStepId");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_messageId_idx" ON "CampaignContactProgress"("messageId");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_threadId_idx" ON "CampaignContactProgress"("threadId");

-- CreateIndex
CREATE INDEX "CampaignTag_workspaceId_idx" ON "CampaignTag"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignTag_userId_idx" ON "CampaignTag"("userId");

-- CreateIndex
CREATE INDEX "CampaignTagMapping_workspaceId_idx" ON "CampaignTagMapping"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignTagMapping_campaignId_idx" ON "CampaignTagMapping"("campaignId");

-- CreateIndex
CREATE INDEX "CampaignTagMapping_tagId_idx" ON "CampaignTagMapping"("tagId");

-- CreateIndex
CREATE UNIQUE INDEX "WarmupAccount_userEmailAccountId_key" ON "WarmupAccount"("userEmailAccountId");

-- CreateIndex
CREATE INDEX "WarmupAccount_workspaceId_idx" ON "WarmupAccount"("workspaceId");

-- CreateIndex
CREATE INDEX "WarmupAccount_userId_idx" ON "WarmupAccount"("userId");

-- CreateIndex
CREATE INDEX "WarmupAccount_isInternalSeed_idx" ON "WarmupAccount"("isInternalSeed");

-- CreateIndex
CREATE INDEX "WarmupAccount_warmupEnabled_idx" ON "WarmupAccount"("warmupEnabled");

-- CreateIndex
CREATE UNIQUE INDEX "WarmupThread_trackingId_key" ON "WarmupThread"("trackingId");

-- CreateIndex
CREATE INDEX "WarmupThread_workspaceId_idx" ON "WarmupThread"("workspaceId");

-- CreateIndex
CREATE INDEX "WarmupThread_initiatorAccountId_idx" ON "WarmupThread"("initiatorAccountId");

-- CreateIndex
CREATE INDEX "WarmupThread_responderAccountId_idx" ON "WarmupThread"("responderAccountId");

-- CreateIndex
CREATE INDEX "WarmupThread_status_idx" ON "WarmupThread"("status");

-- CreateIndex
CREATE INDEX "WarmupDailyLog_workspaceId_idx" ON "WarmupDailyLog"("workspaceId");

-- CreateIndex
CREATE INDEX "WarmupDailyLog_senderAccountId_idx" ON "WarmupDailyLog"("senderAccountId");

-- CreateIndex
CREATE INDEX "WarmupDailyLog_recipientAccountId_idx" ON "WarmupDailyLog"("recipientAccountId");

-- CreateIndex
CREATE INDEX "WarmupDailyLog_warmupThreadId_idx" ON "WarmupDailyLog"("warmupThreadId");

-- CreateIndex
CREATE INDEX "WarmupDailyLog_mailgunMessageId_idx" ON "WarmupDailyLog"("mailgunMessageId");

-- CreateIndex
CREATE INDEX "WarmupDailyLog_status_idx" ON "WarmupDailyLog"("status");

-- CreateIndex
CREATE INDEX "CampaignAuditLog_workspaceId_idx" ON "CampaignAuditLog"("workspaceId");

-- CreateIndex
CREATE INDEX "CampaignAuditLog_createdAt_idx" ON "CampaignAuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "CampaignFolder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "CampaignSchedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignFolder" ADD CONSTRAINT "CampaignFolder_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignFolder" ADD CONSTRAINT "CampaignFolder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignSchedule" ADD CONSTRAINT "CampaignSchedule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignSchedule" ADD CONSTRAINT "CampaignSchedule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignStep" ADD CONSTRAINT "CampaignStep_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignStep" ADD CONSTRAINT "CampaignStep_stepTypeId_fkey" FOREIGN KEY ("stepTypeId") REFERENCES "CampaignStepType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignStep" ADD CONSTRAINT "CampaignStep_parentStepId_fkey" FOREIGN KEY ("parentStepId") REFERENCES "CampaignStep"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignContact" ADD CONSTRAINT "CampaignContact_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignContact" ADD CONSTRAINT "CampaignContact_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignContact" ADD CONSTRAINT "CampaignContact_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignContactProgress" ADD CONSTRAINT "CampaignContactProgress_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignContactProgress" ADD CONSTRAINT "CampaignContactProgress_campaignContactId_fkey" FOREIGN KEY ("campaignContactId") REFERENCES "CampaignContact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignContactProgress" ADD CONSTRAINT "CampaignContactProgress_campaignStepId_fkey" FOREIGN KEY ("campaignStepId") REFERENCES "CampaignStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignTag" ADD CONSTRAINT "CampaignTag_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignTag" ADD CONSTRAINT "CampaignTag_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignTagMapping" ADD CONSTRAINT "CampaignTagMapping_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignTagMapping" ADD CONSTRAINT "CampaignTagMapping_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignTagMapping" ADD CONSTRAINT "CampaignTagMapping_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "CampaignTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupAccount" ADD CONSTRAINT "WarmupAccount_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupAccount" ADD CONSTRAINT "WarmupAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupAccount" ADD CONSTRAINT "WarmupAccount_userEmailAccountId_fkey" FOREIGN KEY ("userEmailAccountId") REFERENCES "UserEmailAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupThread" ADD CONSTRAINT "WarmupThread_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupThread" ADD CONSTRAINT "WarmupThread_initiatorAccountId_fkey" FOREIGN KEY ("initiatorAccountId") REFERENCES "WarmupAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupThread" ADD CONSTRAINT "WarmupThread_responderAccountId_fkey" FOREIGN KEY ("responderAccountId") REFERENCES "WarmupAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupDailyLog" ADD CONSTRAINT "WarmupDailyLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupDailyLog" ADD CONSTRAINT "WarmupDailyLog_senderAccountId_fkey" FOREIGN KEY ("senderAccountId") REFERENCES "WarmupAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupDailyLog" ADD CONSTRAINT "WarmupDailyLog_recipientAccountId_fkey" FOREIGN KEY ("recipientAccountId") REFERENCES "WarmupAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WarmupDailyLog" ADD CONSTRAINT "WarmupDailyLog_warmupThreadId_fkey" FOREIGN KEY ("warmupThreadId") REFERENCES "WarmupThread"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignAuditLog" ADD CONSTRAINT "CampaignAuditLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY (RLS) FOR NEW CAMPAIGN, WARMUP, & CONTACT TABLES
-- ---------------------------------------------------------------------------
ALTER TABLE "Contact" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Campaign" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignFolder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignSchedule" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignStepType" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignStep" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignContact" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignContactProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignTag" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignTagMapping" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WarmupAccount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WarmupThread" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WarmupDailyLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CampaignAuditLog" ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- WORKSPACE ISOLATION RLS POLICIES FOR TENANTED TABLES
-- ---------------------------------------------------------------------------

-- Contact Isolation
CREATE POLICY "workspace_isolation_Contact" ON "Contact"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- Campaign Isolation
CREATE POLICY "workspace_isolation_Campaign" ON "Campaign"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignFolder Isolation
CREATE POLICY "workspace_isolation_CampaignFolder" ON "CampaignFolder"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignSchedule Isolation
CREATE POLICY "workspace_isolation_CampaignSchedule" ON "CampaignSchedule"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignStep Isolation
CREATE POLICY "workspace_isolation_CampaignStep" ON "CampaignStep"
  FOR ALL TO authenticated
  USING ((SELECT "workspaceId" FROM "Campaign" WHERE "id" = "campaignId") = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ((SELECT "workspaceId" FROM "Campaign" WHERE "id" = "campaignId") = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignContact Isolation
CREATE POLICY "workspace_isolation_CampaignContact" ON "CampaignContact"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignContactProgress Isolation
CREATE POLICY "workspace_isolation_CampaignContactProgress" ON "CampaignContactProgress"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignTag Isolation
CREATE POLICY "workspace_isolation_CampaignTag" ON "CampaignTag"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignTagMapping Isolation
CREATE POLICY "workspace_isolation_CampaignTagMapping" ON "CampaignTagMapping"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- WarmupAccount Isolation
CREATE POLICY "workspace_isolation_WarmupAccount" ON "WarmupAccount"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- WarmupThread Isolation
CREATE POLICY "workspace_isolation_WarmupThread" ON "WarmupThread"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- WarmupDailyLog Isolation
CREATE POLICY "workspace_isolation_WarmupDailyLog" ON "WarmupDailyLog"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- ---------------------------------------------------------------------------
-- AUDIT & SEED REFERENCE DATA ACCESS CONTROLS (Service Role Only)
-- ---------------------------------------------------------------------------

-- CampaignAuditLog: INSERT-only from authenticated/users, read-only via API controller
CREATE POLICY "insert_only_CampaignAuditLog" ON "CampaignAuditLog"
  FOR INSERT TO authenticated
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

-- CampaignStepType: System-wide read-only seed reference table.
-- Revoke execution/read from standard client roles, restricting to service role.
REVOKE SELECT ON "CampaignStepType" FROM anon, authenticated;

