import type { Metadata } from "next";
import LoginClient from "./login-client";

export const metadata: Metadata = {
  title: "Sign in — Reachvo",
  description: "Sign in to your Reachvo workspace.",
};

export default function LoginPage() {
  return <LoginClient />;
}
