-- AlterTable
ALTER TABLE "CreatorPost" ADD COLUMN     "candidateProcessed" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "CreatorPost_workspaceId_outlierScore_candidateProcessed_idx" ON "CreatorPost"("workspaceId", "outlierScore", "candidateProcessed");
