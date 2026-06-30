import type { Metadata } from "next";
import { Sora, Manrope } from "next/font/google";
import { ThemeProvider } from "@/lib/theme";
import "../globals.css";

import { Toaster } from "@/components/ui/sonner";
import { AuthErrorToast } from "@/components/app/auth-error-toast";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Reachvo",
  description: "Reachvo is building the premium AI workspace for LinkedIn growth, outreach, and email deliverability.",
};

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${sora.variable} ${manrope.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <ThemeProvider>
            {children}
            <Toaster />
            <AuthErrorToast />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

