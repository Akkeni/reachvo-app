import type { Metadata } from "next";
import { Sora, Manrope } from "next/font/google";
import { ThemeProvider } from "@/lib/theme";
import "./globals.css";

import { Toaster } from "@/components/ui/sonner";
import { AuthErrorToast } from "@/components/app/auth-error-toast";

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          {children}
          <Toaster />
          <AuthErrorToast />
        </ThemeProvider>
      </body>
    </html>
  );
}
