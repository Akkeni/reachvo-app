import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/**
 * Validates the user's Supabase session on the server side.
 * If the user has a valid session, returns the user object.
 * If the user does not have a valid session, redirects to the login page.
 */
export async function requireAuth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

/**
 * Checks the user's session validity.
 * Returns true if the user is authenticated, false otherwise.
 */
export async function checkSession(): Promise<boolean> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return !!user;
}
