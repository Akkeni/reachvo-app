-- Create auth schema if not exists (Prisma shadow database workaround)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
        CREATE SCHEMA auth;
        CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid AS 'SELECT null::uuid;' LANGUAGE sql;
    END IF;
END $$;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AiAuditLog_workspaceId_createdAt_idx" ON "AiAuditLog"("workspaceId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CreatorPost_workspaceId_outlierScore_idx" ON "CreatorPost"("workspaceId", "outlierScore");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "IngestionAuditLog_workspaceId_createdAt_idx" ON "IngestionAuditLog"("workspaceId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "ViralFinderResult" ADD CONSTRAINT "ViralFinderResult_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngestionAuditLog" ADD CONSTRAINT "IngestionAuditLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiAuditLog" ADD CONSTRAINT "AiAuditLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security (RLS) Helper Function
CREATE OR REPLACE FUNCTION public.get_user_workspace_ids()
RETURNS TABLE (workspace_id text) SECURITY DEFINER AS $$
BEGIN
  RETURN QUERY
  SELECT "workspaceId" FROM public."User" WHERE "id" = auth.uid()::text;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on Tables
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Workspace" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MonitoredCreator" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CreatorPost" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CreatorCandidate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ViralFinderResult" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "IngestionAuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AiAuditLog" ENABLE ROW LEVEL SECURITY;

-- Create Security Policies
CREATE POLICY user_self_policy ON "User" FOR ALL USING (id = auth.uid()::text);
CREATE POLICY workspace_access_policy ON "Workspace" FOR ALL USING (id IN (SELECT get_user_workspace_ids()));
CREATE POLICY monitored_creator_policy ON "MonitoredCreator" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
CREATE POLICY creator_post_policy ON "CreatorPost" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
CREATE POLICY creator_candidate_policy ON "CreatorCandidate" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
CREATE POLICY viral_finder_result_policy ON "ViralFinderResult" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
CREATE POLICY ingestion_audit_log_policy ON "IngestionAuditLog" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
CREATE POLICY ai_audit_log_policy ON "AiAuditLog" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
