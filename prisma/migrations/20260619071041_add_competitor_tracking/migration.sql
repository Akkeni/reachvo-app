-- CreateTable
CREATE TABLE "TrackedCompetitor" (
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
    "followersCount" INTEGER NOT NULL DEFAULT 0,
    "avgEngagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastFetchedAt" TIMESTAMP(3),

    CONSTRAINT "TrackedCompetitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompetitorPost" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "trackedCompetitorId" TEXT,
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

    CONSTRAINT "CompetitorPost_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrackedCompetitor_workspaceId_idx" ON "TrackedCompetitor"("workspaceId");

-- CreateIndex
CREATE INDEX "TrackedCompetitor_isActive_idx" ON "TrackedCompetitor"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "TrackedCompetitor_workspaceId_linkedinUrl_key" ON "TrackedCompetitor"("workspaceId", "linkedinUrl");

-- CreateIndex
CREATE UNIQUE INDEX "CompetitorPost_platformPostId_key" ON "CompetitorPost"("platformPostId");

-- CreateIndex
CREATE INDEX "CompetitorPost_workspaceId_idx" ON "CompetitorPost"("workspaceId");

-- CreateIndex
CREATE INDEX "CompetitorPost_trackedCompetitorId_idx" ON "CompetitorPost"("trackedCompetitorId");

-- CreateIndex
CREATE INDEX "CompetitorPost_postedAt_idx" ON "CompetitorPost"("postedAt");

-- CreateIndex
CREATE INDEX "CompetitorPost_outlierScore_idx" ON "CompetitorPost"("outlierScore");

-- CreateIndex
CREATE INDEX "CompetitorPost_workspaceId_postedAt_idx" ON "CompetitorPost"("workspaceId", "postedAt");

-- CreateIndex
CREATE INDEX "CompetitorPost_workspaceId_outlierScore_idx" ON "CompetitorPost"("workspaceId", "outlierScore");

-- AddForeignKey
ALTER TABLE "TrackedCompetitor" ADD CONSTRAINT "TrackedCompetitor_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitorPost" ADD CONSTRAINT "CompetitorPost_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetitorPost" ADD CONSTRAINT "CompetitorPost_trackedCompetitorId_fkey" FOREIGN KEY ("trackedCompetitorId") REFERENCES "TrackedCompetitor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
