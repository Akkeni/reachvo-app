-- CreateTable
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'free',

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonitoredCreator" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "linkedinUrl" TEXT NOT NULL,
    "linkedinId" TEXT,
    "name" TEXT NOT NULL,
    "headline" TEXT,
    "bio" TEXT,
    "avatarUrl" TEXT,
    "category" TEXT NOT NULL DEFAULT 'general',
    "languageCode" TEXT DEFAULT 'en',
    "countryCode" TEXT,
    "location" TEXT,
    "rawMetadata" JSONB,
    "followersCount" INTEGER NOT NULL DEFAULT 0,
    "avgEngagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "priorityScore" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastFetchedAt" TIMESTAMP(3),
    "tier" TEXT NOT NULL DEFAULT 'standard',

    CONSTRAINT "MonitoredCreator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatorPost" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "monitoredCreatorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "platformPostId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "postText" TEXT NOT NULL,
    "postUrl" TEXT,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "comments" INTEGER NOT NULL DEFAULT 0,
    "reposts" INTEGER NOT NULL DEFAULT 0,
    "followers" INTEGER NOT NULL DEFAULT 0,
    "engagementScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "engagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "outlierScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "postedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreatorPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatorCandidate" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "linkedinUrl" TEXT NOT NULL,
    "name" TEXT,
    "headline" TEXT,
    "bio" TEXT,
    "avatarUrl" TEXT,
    "location" TEXT,
    "rawMetadata" JSONB,
    "followersCount" INTEGER NOT NULL DEFAULT 0,
    "avgEngagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "discoveredFromCreatorId" TEXT,
    "discoveryReason" TEXT NOT NULL,
    "candidateScore" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "commentLikes" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CreatorCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ViralFinderResult" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "linkedinUrl" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "resultPayload" JSONB NOT NULL,

    CONSTRAINT "ViralFinderResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngestionAuditLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspaceId" TEXT NOT NULL,
    "monitoredCreatorId" TEXT,
    "jobId" TEXT NOT NULL,
    "pipelineType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "postsIngested" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,

    CONSTRAINT "IngestionAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiAuditLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "latencyMs" INTEGER NOT NULL,
    "errorMessage" TEXT,

    CONSTRAINT "AiAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_workspaceId_idx" ON "User"("workspaceId");

-- CreateIndex
CREATE INDEX "MonitoredCreator_workspaceId_idx" ON "MonitoredCreator"("workspaceId");

-- CreateIndex
CREATE INDEX "MonitoredCreator_isActive_idx" ON "MonitoredCreator"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "MonitoredCreator_workspaceId_linkedinUrl_key" ON "MonitoredCreator"("workspaceId", "linkedinUrl");

-- CreateIndex
CREATE UNIQUE INDEX "CreatorPost_platformPostId_key" ON "CreatorPost"("platformPostId");

-- CreateIndex
CREATE INDEX "CreatorPost_workspaceId_idx" ON "CreatorPost"("workspaceId");

-- CreateIndex
CREATE INDEX "CreatorPost_monitoredCreatorId_idx" ON "CreatorPost"("monitoredCreatorId");

-- CreateIndex
CREATE INDEX "CreatorPost_postedAt_idx" ON "CreatorPost"("postedAt");

-- CreateIndex
CREATE INDEX "CreatorPost_outlierScore_idx" ON "CreatorPost"("outlierScore");

-- CreateIndex
CREATE INDEX "CreatorPost_workspaceId_postedAt_idx" ON "CreatorPost"("workspaceId", "postedAt");

-- CreateIndex
CREATE INDEX "CreatorCandidate_workspaceId_idx" ON "CreatorCandidate"("workspaceId");

-- CreateIndex
CREATE INDEX "CreatorCandidate_status_idx" ON "CreatorCandidate"("status");

-- CreateIndex
CREATE UNIQUE INDEX "CreatorCandidate_workspaceId_linkedinUrl_key" ON "CreatorCandidate"("workspaceId", "linkedinUrl");

-- CreateIndex
CREATE INDEX "ViralFinderResult_workspaceId_idx" ON "ViralFinderResult"("workspaceId");

-- CreateIndex
CREATE INDEX "ViralFinderResult_expiresAt_idx" ON "ViralFinderResult"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ViralFinderResult_workspaceId_linkedinUrl_key" ON "ViralFinderResult"("workspaceId", "linkedinUrl");

-- CreateIndex
CREATE INDEX "IngestionAuditLog_workspaceId_idx" ON "IngestionAuditLog"("workspaceId");

-- CreateIndex
CREATE INDEX "IngestionAuditLog_createdAt_idx" ON "IngestionAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "IngestionAuditLog_pipelineType_idx" ON "IngestionAuditLog"("pipelineType");

-- CreateIndex
CREATE INDEX "AiAuditLog_workspaceId_idx" ON "AiAuditLog"("workspaceId");

-- CreateIndex
CREATE INDEX "AiAuditLog_userId_idx" ON "AiAuditLog"("userId");

-- CreateIndex
CREATE INDEX "AiAuditLog_feature_idx" ON "AiAuditLog"("feature");

-- CreateIndex
CREATE INDEX "AiAuditLog_createdAt_idx" ON "AiAuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonitoredCreator" ADD CONSTRAINT "MonitoredCreator_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorPost" ADD CONSTRAINT "CreatorPost_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorPost" ADD CONSTRAINT "CreatorPost_monitoredCreatorId_fkey" FOREIGN KEY ("monitoredCreatorId") REFERENCES "MonitoredCreator"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorCandidate" ADD CONSTRAINT "CreatorCandidate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorCandidate" ADD CONSTRAINT "CreatorCandidate_discoveredFromCreatorId_fkey" FOREIGN KEY ("discoveredFromCreatorId") REFERENCES "MonitoredCreator"("id") ON DELETE SET NULL ON UPDATE CASCADE;
