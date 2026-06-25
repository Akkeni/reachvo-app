import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Key } from "lucide-react";
import { getTranslations } from "next-intl/server";

export const metadata: Metadata = {
  title: "Passwordless Sign-In — Reachvo",
  description: "Learn how to access your Reachvo account using passwordless OTP credentials.",
};

export default async function ForgotPasswordPage() {
  const t = await getTranslations("Auth.passwordless");
  return (
    <Card className="border-border/60 shadow-elegant">
      <CardContent className="p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
          <Key className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("description")}
        </p>
        <Button asChild className="mt-6 w-full bg-gradient-primary text-primary-foreground">
          <Link href="/login">{t("goToLogin")}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

