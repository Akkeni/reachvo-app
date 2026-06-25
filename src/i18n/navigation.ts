import { createNavigation } from "next-intl/navigation";

export const locales = ["en", "nl", "da", "de", "es", "fi", "fr", "fr-CA", "it", "no", "pt", "pt-BR", "sv"] as const;
export const localePrefix = "always"; // or "as-needed"

export const { Link, redirect, usePathname, useRouter } = createNavigation({
  locales,
  localePrefix,
});

