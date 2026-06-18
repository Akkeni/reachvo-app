-- Create auth schema if not exists (Prisma shadow database workaround)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
        CREATE SCHEMA auth;
    END IF;
    -- Create dummy auth.users table if it doesn't exist so trigger can compile
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'auth' AND tablename = 'users') THEN
        CREATE TABLE auth.users (
            id uuid PRIMARY KEY,
            email text,
            raw_user_meta_data jsonb
        );
    END IF;
END $$;

-- Trigger function to synchronize auth.users to public.User
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  default_workspace_id text;
BEGIN
  -- Extract workspaceId from user metadata
  default_workspace_id := new.raw_user_meta_data->>'workspaceId';

  -- If no workspaceId was provided, associate with the first existing workspace
  IF default_workspace_id IS NULL THEN
    SELECT id INTO default_workspace_id FROM public."Workspace" LIMIT 1;
  END IF;

  -- Fallback to a default workspace ID if none exists yet
  IF default_workspace_id IS NULL THEN
    default_workspace_id := 'default-workspace';
    INSERT INTO public."Workspace" (id, name, plan, "createdAt", "updatedAt")
    VALUES (default_workspace_id, 'Default Workspace', 'free', now(), now())
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Insert or update user record in public schema
  INSERT INTO public."User" (id, email, "workspaceId", role, "createdAt", "updatedAt")
  VALUES (
    new.id::text, 
    new.email, 
    default_workspace_id, 
    COALESCE(new.raw_user_meta_data->>'role', 'member'),
    now(), 
    now()
  )
  ON CONFLICT (id) DO UPDATE 
  SET email = EXCLUDED.email, "updatedAt" = now();
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger binding
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();