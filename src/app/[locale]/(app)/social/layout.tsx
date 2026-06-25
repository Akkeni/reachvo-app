"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { PageHeader } from "@/components/app/page-header";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/social/hooks", label: "Hook Generator" },
  { href: "/social/compose", label: "Compose" },
  { href: "/social/drafts", label: "Drafts" },
];

export default function SocialLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCalendar = pathname === "/social/calendar";

  return (
    <div className="space-y-6">
      <PageHeader 
        title={isCalendar ? "Social Calendar" : "Content Studio"} 
        description={isCalendar ? "Manage and schedule your LinkedIn content visual timeline." : "Schedule, design, and analyze your content pipelines."} 
      />
      {!isCalendar && (
        <nav className="flex gap-1 border-b border-border/60">
          {tabs.map((t) => {
            const active = pathname === t.href || pathname.startsWith(t.href + "/");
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
      )}
      <div>{children}</div>
    </div>
  );
}
