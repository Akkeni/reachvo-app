import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/logo";
import { getTranslations } from "next-intl/server";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const t = await getTranslations("Auth.layout");

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-background px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "var(--gradient-hero)" }}
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        {children}
        <div className="mt-6 text-center text-xs text-muted-foreground">
          {t("agreeText")}{" "}
          <Link href="/terms" className="underline hover:text-foreground transition-colors">{t("terms")}</Link>{" "}
          {t("and")}{" "}
          <Link href="/privacy" className="underline hover:text-foreground transition-colors">{t("privacy")}</Link>.
        </div>
      </div>
    </div>
  );
}

