import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Key } from "lucide-react";

export const metadata: Metadata = {
  title: "Passwordless Sign-In — Reachvo",
  description: "Learn how to access your Reachvo account using passwordless OTP credentials.",
};

export default function ForgotPasswordPage() {
  return (
    <Card className="border-border/60 shadow-elegant">
      <CardContent className="p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
          <Key className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">Reachvo is passwordless</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          To maximize account security, Reachvo does not use passwords. You can sign in using a secure one-time code sent directly to your work email.
        </p>
        <Button asChild className="mt-6 w-full bg-gradient-primary text-primary-foreground">
          <Link href="/login">Go to login</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
