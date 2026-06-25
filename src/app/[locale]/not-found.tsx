import { redirect } from "next/navigation";
import { checkSession } from "@/lib/auth-session-helper";

export default async function NotFound() {
  const isAuthed = await checkSession();

  if (isAuthed) {
    // Session is valid -> redirect to dashboard page
    redirect("/dashboard");
  } else {
    // Session is not valid -> redirect to login page
    redirect("/login");
  }

  return null;
}
