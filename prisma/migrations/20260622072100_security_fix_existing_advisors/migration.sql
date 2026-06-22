-- ---------------------------------------------------------------------------
-- SECURITY REMEDIATIONS FOR PRE-EXISTING ADVISOR FINDINGS
-- ---------------------------------------------------------------------------

-- 1. Enable RLS on _prisma_migrations and restrict public access
-- (Commented out because this fails shadow database checks in prisma migrate: public._prisma_migrations does not exist on new shadows)
-- ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
-- REVOKE ALL ON public._prisma_migrations FROM anon, authenticated, public;

-- 2. Restrict search_path on get_user_workspace_ids and revoke direct anon/auth execution privileges
ALTER FUNCTION public.get_user_workspace_ids() SET search_path = public, auth;
REVOKE EXECUTE ON FUNCTION public.get_user_workspace_ids() FROM public, anon, authenticated;

-- 3. Restrict search_path on handle_new_user and revoke direct anon/auth execution privileges
ALTER FUNCTION public.handle_new_user() SET search_path = public, auth;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;