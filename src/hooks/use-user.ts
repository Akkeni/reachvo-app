import { useEffect, useState } from "react";

export interface UserSession {
  id: string;
  email: string;
  workspaceId: string;
  role: string;
  fullName: string | null;
}

export function useUser() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function fetchSession() {
      try {
        const res = await fetch("/api/auth/session");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.authenticated) {
            setUser(data.user);
          }
        }
      } catch (err) {
        console.error("Error fetching session:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    fetchSession();
    return () => {
      isMounted = false;
    };
  }, []);

  return { user, loading };
}
