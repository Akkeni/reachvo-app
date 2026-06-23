"use client";

import { useEffect } from "react";
import { toast } from "sonner";

export function AuthErrorToast() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Helper to extract query parameters from search or hash
    const params = new URLSearchParams(window.location.search);
    
    // Also parse hash parameters in case they are in the hash fragment
    const hash = window.location.hash;
    const hashParams = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);

    const error = params.get("error") || hashParams.get("error");
    const errorDescription = params.get("error_description") || hashParams.get("error_description");

    if (error || errorDescription) {
      const message = errorDescription 
        ? decodeURIComponent(errorDescription.replace(/\+/g, " "))
        : "An authentication error occurred.";
      
      toast.error(message, {
        duration: 8000,
        id: "auth-redirect-error", // Prevent duplicate toasts on mount
      });

      // Clean up the URL parameters so they don't trigger the toast again on page refreshes
      const url = new URL(window.location.href);
      url.searchParams.delete("error");
      url.searchParams.delete("error_code");
      url.searchParams.delete("error_description");
      url.hash = "";
      window.history.replaceState({}, document.title, url.pathname + url.search);
    }
  }, []);

  return null;
}
