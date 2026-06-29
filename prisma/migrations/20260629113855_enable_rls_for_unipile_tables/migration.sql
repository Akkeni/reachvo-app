-- ---------------------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------------
ALTER TABLE "SystemSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UnipileAuthIntent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UnipileIntentCheckpoint" ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- WORKSPACE ISOLATION RLS POLICIES
-- ---------------------------------------------------------------------------
CREATE POLICY "workspace_isolation_UnipileAuthIntent" ON "UnipileAuthIntent"
  FOR ALL TO authenticated
  USING ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text))
  WITH CHECK ("workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text));

CREATE POLICY "workspace_isolation_UnipileIntentCheckpoint" ON "UnipileIntentCheckpoint"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "UnipileAuthIntent" i
      WHERE i."id" = "authIntentId"
      AND i."workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "UnipileAuthIntent" i
      WHERE i."id" = "authIntentId"
      AND i."workspaceId" = (SELECT "workspaceId" FROM "User" WHERE "id" = auth.uid()::text)
    )
  );