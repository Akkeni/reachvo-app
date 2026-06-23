import type { Metadata } from "next";
import SignupClient from "./signup-client";

export const metadata: Metadata = {
  title: "Create account — Reachvo",
  description: "Start growing on LinkedIn with Reachvo. Free forever plan.",
};

export default function SignupPage() {
  return <SignupClient />;
}
