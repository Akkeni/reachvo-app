-- CreateTable
CREATE TABLE "HookGeneration" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "topic" TEXT NOT NULL,
    "targetAudience" TEXT NOT NULL,
    "tone" TEXT NOT NULL,
    "framework" TEXT NOT NULL,
    "generatedHooks" JSONB NOT NULL,
    "selectedHook" TEXT,
    "copiedAt" TIMESTAMP(3),
    "feedback" JSONB,

    CONSTRAINT "HookGeneration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HookAnalytics" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "hooksGenerated" INTEGER NOT NULL DEFAULT 0,
    "hooksCopied" INTEGER NOT NULL DEFAULT 0,
    "hooksRegenerated" INTEGER NOT NULL DEFAULT 0,
    "hooksLiked" INTEGER NOT NULL DEFAULT 0,
    "hooksDisliked" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HookAnalytics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HookGeneration_workspaceId_idx" ON "HookGeneration"("workspaceId");

-- CreateIndex
CREATE INDEX "HookGeneration_framework_idx" ON "HookGeneration"("framework");

-- CreateIndex
CREATE UNIQUE INDEX "HookAnalytics_workspaceId_key" ON "HookAnalytics"("workspaceId");

-- CreateIndex
CREATE INDEX "HookAnalytics_workspaceId_idx" ON "HookAnalytics"("workspaceId");

-- AddForeignKey
ALTER TABLE "HookGeneration" ADD CONSTRAINT "HookGeneration_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HookAnalytics" ADD CONSTRAINT "HookAnalytics_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
