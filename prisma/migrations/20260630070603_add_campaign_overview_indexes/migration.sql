-- CreateIndex
CREATE INDEX "CampaignContact_status_idx" ON "CampaignContact"("status");

-- CreateIndex
CREATE INDEX "CampaignContact_campaignId_status_idx" ON "CampaignContact"("campaignId", "status");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_status_idx" ON "CampaignContactProgress"("status");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_executedAt_idx" ON "CampaignContactProgress"("executedAt");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_bouncedAt_idx" ON "CampaignContactProgress"("bouncedAt");

-- CreateIndex
CREATE INDEX "CampaignContactProgress_workspaceId_status_idx" ON "CampaignContactProgress"("workspaceId", "status");
