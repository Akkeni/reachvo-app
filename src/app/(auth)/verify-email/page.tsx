import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MailCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Verify email — Reachvo",
  description: "Confirm your email to activate Reachvo.",
};

export default function VerifyEmailPage() {
  return (
    <Card className="border-border/60 shadow-elegant">
      <CardContent className="p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
          <MailCheck className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">Check your inbox</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We've sent a confirmation link to your email. Click it to activate your workspace.
        </p>
        <Button asChild className="mt-6 bg-gradient-primary text-primary-foreground">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
