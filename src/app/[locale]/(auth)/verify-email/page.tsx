import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MailCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = {
  title: "Verify email — Reachvo",
  description: "Confirm your email to activate Reachvo.",
};

export default async function VerifyEmailPage() {
  const t = await getTranslations("Auth.verifyEmail");
  return (
    <Card className="border-border/60 shadow-elegant">
      <CardContent className="p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
          <MailCheck className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("description")}
        </p>
        <Button asChild className="mt-6 bg-gradient-primary text-primary-foreground">
          <Link href="/login">{t("backToSignIn")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

