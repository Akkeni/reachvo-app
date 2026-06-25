"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/linkedin", label: "Overview", exact: true },
  { href: "/linkedin/profile", label: "Profile analytics" },
  { href: "/linkedin/competitors", label: "Competitors" },
  { href: "/linkedin/insights", label: "Growth insights" },
];

export default function LinkedInLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="space-y-6">
      <PageHeader
        title="LinkedIn Intelligence"
        description="Deep analytics on your profile, audience, engagement, and competitors."
      />
      <nav className="flex gap-1 border-b border-border/60">
        {tabs.map((t) => {
          const active = t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "border-b-2 px-3 py-2 text-sm transition-colors",
                active
                  ? "border-primary text-foreground font-medium"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
      <div>{children}</div>
    </div>
  );
}
