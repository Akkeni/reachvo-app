-- CreateTable
CREATE TABLE "AuthAuditLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,
    "workspaceId" TEXT,
    "event" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "status" TEXT NOT NULL,
    "failureReason" TEXT,

    CONSTRAINT "AuthAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuthAuditLog_userId_idx" ON "AuthAuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuthAuditLog_event_idx" ON "AuthAuditLog"("event");

-- CreateIndex
CREATE INDEX "AuthAuditLog_createdAt_idx" ON "AuthAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuthAuditLog_workspaceId_createdAt_idx" ON "AuthAuditLog"("workspaceId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "AuthAuditLog" ADD CONSTRAINT "AuthAuditLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- UPGRADE TRIGGER: Create a new isolated workspace for every new user registration
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  new_workspace_id text;
  user_full_name text;
  new_workspace_name text;
BEGIN
  -- Extract workspaceId from user metadata
  new_workspace_id := new.raw_user_meta_data->>'workspaceId';

  -- If no workspaceId was explicitly provided (standard signup/oauth flow), create an isolated workspace
  IF new_workspace_id IS NULL THEN
    new_workspace_id := 'ws_' || lower(replace(gen_random_uuid()::text, '-', ''));
    user_full_name := COALESCE(new.raw_user_meta_data->>'full_name', new.email);
    new_workspace_name := user_full_name || ' Workspace';

    INSERT INTO public."Workspace" (id, name, plan, "createdAt", "updatedAt")
    VALUES (new_workspace_id, new_workspace_name, 'free', now(), now());
  END IF;

  -- Insert or update user record in public schema
  INSERT INTO public."User" (id, email, "workspaceId", role, "createdAt", "updatedAt")
  VALUES (
    new.id::text, 
    new.email, 
    new_workspace_id, 
    COALESCE(new.raw_user_meta_data->>'role', 'member'),
    now(), 
    now()
  )
  ON CONFLICT (id) DO UPDATE 
  SET email = EXCLUDED.email, "updatedAt" = now();
  
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) FOR NEW & HARDENED TABLES
-- ---------------------------------------------------------------------------

-- Enable RLS on newly added model
ALTER TABLE public."AuthAuditLog" ENABLE ROW LEVEL SECURITY;

-- Enable RLS on previously disabled competitor tables (as recommended by the Supabase MCP audit)
ALTER TABLE public."TrackedCompetitor" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."CompetitorPost" ENABLE ROW LEVEL SECURITY;

-- Policy for AuthAuditLog: authenticated users can read their own logs; admin role / service client can insert
CREATE POLICY auth_audit_log_read_own ON public."AuthAuditLog"
  FOR SELECT TO authenticated
  USING ("userId" = (SELECT auth.uid()::text));

-- Policy for TrackedCompetitor: restrict operations to members of the parent workspace
CREATE POLICY competitor_workspace_policy ON public."TrackedCompetitor"
  FOR ALL TO authenticated
  USING ("workspaceId" IN (SELECT get_user_workspace_ids()))
  WITH CHECK ("workspaceId" IN (SELECT get_user_workspace_ids()));

-- Policy for CompetitorPost: restrict operations to members of the parent workspace
CREATE POLICY competitor_post_workspace_policy ON public."CompetitorPost"
  FOR ALL TO authenticated
  USING ("workspaceId" IN (SELECT get_user_workspace_ids()))
  WITH CHECK ("workspaceId" IN (SELECT get_user_workspace_ids()));

