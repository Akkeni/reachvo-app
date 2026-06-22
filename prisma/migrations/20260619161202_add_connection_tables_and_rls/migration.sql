-- CreateTable
CREATE TABLE "UserEmailAccount" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "email" TEXT,
    "displayName" TEXT,
    "profilePic" TEXT,
    "provider" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "expiresAt" TIMESTAMP(3),
    "smtpHost" TEXT,
    "smtpPort" INTEGER,
    "smtpSsl" BOOLEAN NOT NULL DEFAULT false,
    "smtpLogin" TEXT,
    "smtpPassword" TEXT,
    "imapHost" TEXT,
    "imapPort" INTEGER,
    "imapSsl" BOOLEAN NOT NULL DEFAULT false,
    "imapLogin" TEXT,
    "imapPassword" TEXT,
    "senderName" TEXT,
    "encryptionKeyId" TEXT NOT NULL,
    "dailyLimit" INTEGER NOT NULL DEFAULT 50,
    "lastSentAt" TIMESTAMP(3),
    "lastBounceCheckAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isWarmup" BOOLEAN NOT NULL DEFAULT false,
    "autoWarmup" BOOLEAN NOT NULL DEFAULT false,
    "warmupPausedUntil" TIMESTAMP(3),
    "warmupStartedAt" TIMESTAMP(3),
    "healthScore" INTEGER NOT NULL DEFAULT 0,
    "healthStatus" TEXT NOT NULL DEFAULT 'healthy',
    "reputationDegraded" BOOLEAN NOT NULL DEFAULT false,
    "lastWarningAt" TIMESTAMP(3),
    "extraConfig" JSONB,
    "status" TEXT NOT NULL DEFAULT 'connected',
    "lastVerifiedAt" TIMESTAMP(3),

    CONSTRAINT "UserEmailAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserLinkedInAccount" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "linkedinEmail" TEXT,
    "linkedinId" TEXT,
    "fullName" TEXT,
    "profilePictureUrl" TEXT,
    "liAt" TEXT NOT NULL,
    "jsessionid" VARCHAR(255) NOT NULL,
    "userAgent" TEXT,
    "unipileAccountId" TEXT,
    "proxyUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'connected',
    "isWarmup" BOOLEAN NOT NULL DEFAULT false,
    "warmupStartedAt" TIMESTAMP(3),
    "healthScore" INTEGER NOT NULL DEFAULT 100,
    "healthStatus" TEXT NOT NULL DEFAULT 'healthy',
    "lastWarningAt" TIMESTAMP(3),
    "lastVerifiedAt" TIMESTAMP(3),
    "maxVisitsPer24h" INTEGER NOT NULL DEFAULT 30,
    "maxPostRetrievalsPer24h" INTEGER NOT NULL DEFAULT 20,
    "maxPostCommentsPer24h" INTEGER NOT NULL DEFAULT 10,
    "maxFollowsPer24h" INTEGER NOT NULL DEFAULT 20,
    "maxNetworkChecksPer24h" INTEGER NOT NULL DEFAULT 30,
    "inviteRampUpPerDay" INTEGER NOT NULL DEFAULT 5,
    "maxInvitesPer24h" INTEGER NOT NULL DEFAULT 20,
    "maxWithdrawalsPer24h" INTEGER NOT NULL DEFAULT 30,
    "maxLikesPer24h" INTEGER NOT NULL DEFAULT 30,
    "maxEndorsementsPer24h" INTEGER NOT NULL DEFAULT 20,
    "maxMessagesPer24h" INTEGER NOT NULL DEFAULT 30,
    "liA" TEXT,
    "accountType" TEXT NOT NULL DEFAULT 'basic',
    "maxInmailsPer24h" INTEGER NOT NULL DEFAULT 0,
    "maxSalesNavMessagesPer24h" INTEGER NOT NULL DEFAULT 0,
    "encryptionKeyId" TEXT NOT NULL,
    "lastSentAt" TIMESTAMP(3),

    CONSTRAINT "UserLinkedInAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserEmailAccount_workspaceId_idx" ON "UserEmailAccount"("workspaceId");

-- CreateIndex
CREATE INDEX "UserEmailAccount_isActive_idx" ON "UserEmailAccount"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "UserEmailAccount_workspaceId_email_key" ON "UserEmailAccount"("workspaceId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "UserLinkedInAccount_unipileAccountId_key" ON "UserLinkedInAccount"("unipileAccountId");

-- CreateIndex
CREATE INDEX "UserLinkedInAccount_workspaceId_idx" ON "UserLinkedInAccount"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "UserLinkedInAccount_workspaceId_unipileAccountId_key" ON "UserLinkedInAccount"("workspaceId", "unipileAccountId");

-- AddForeignKey
ALTER TABLE "UserEmailAccount" ADD CONSTRAINT "UserEmailAccount_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserEmailAccount" ADD CONSTRAINT "UserEmailAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLinkedInAccount" ADD CONSTRAINT "UserLinkedInAccount_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserLinkedInAccount" ADD CONSTRAINT "UserLinkedInAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) FOR NEW CONNECTION TABLES
-- ---------------------------------------------------------------------------

-- Enable RLS
ALTER TABLE "UserEmailAccount" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserLinkedInAccount" ENABLE ROW LEVEL SECURITY;

-- Isolation policies scoped to workspace
CREATE POLICY "workspace_isolation_email" ON "UserEmailAccount"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

CREATE POLICY "workspace_isolation_linkedin" ON "UserLinkedInAccount"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

