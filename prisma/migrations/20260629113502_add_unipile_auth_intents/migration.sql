-- CreateTable
CREATE TABLE "SystemSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "UnipileAuthIntent" (
    "id" TEXT NOT NULL,
    "unipileIntentId" TEXT,
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'linkedin',
    "status" TEXT NOT NULL,
    "proxyCountry" CHAR(2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastCheckpointId" TEXT,

    CONSTRAINT "UnipileAuthIntent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnipileIntentCheckpoint" (
    "id" TEXT NOT NULL,
    "authIntentId" TEXT NOT NULL,
    "checkpointId" TEXT,
    "type" TEXT,
    "status" TEXT NOT NULL,
    "payloadMetadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "solvedAt" TIMESTAMP(3),

    CONSTRAINT "UnipileIntentCheckpoint_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UnipileAuthIntent_unipileIntentId_key" ON "UnipileAuthIntent"("unipileIntentId");

-- CreateIndex
CREATE INDEX "UnipileAuthIntent_workspaceId_idx" ON "UnipileAuthIntent"("workspaceId");

-- CreateIndex
CREATE INDEX "UnipileAuthIntent_userId_idx" ON "UnipileAuthIntent"("userId");

-- CreateIndex
CREATE INDEX "UnipileIntentCheckpoint_authIntentId_idx" ON "UnipileIntentCheckpoint"("authIntentId");

-- AddForeignKey
ALTER TABLE "UnipileAuthIntent" ADD CONSTRAINT "UnipileAuthIntent_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnipileIntentCheckpoint" ADD CONSTRAINT "UnipileIntentCheckpoint_authIntentId_fkey" FOREIGN KEY ("authIntentId") REFERENCES "UnipileAuthIntent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

