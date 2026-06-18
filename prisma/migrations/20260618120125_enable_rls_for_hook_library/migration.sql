-- Enable Row Level Security (RLS)
ALTER TABLE "HookGeneration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HookAnalytics" ENABLE ROW LEVEL SECURITY;

-- Create Security Policies
CREATE POLICY hook_generation_policy ON "HookGeneration" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));
CREATE POLICY hook_analytics_policy ON "HookAnalytics" FOR ALL USING ("workspaceId" IN (SELECT get_user_workspace_ids()));