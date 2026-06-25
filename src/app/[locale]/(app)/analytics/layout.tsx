"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Download, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/analytics", label: "Overview" },
  { href: "/analytics/growth", label: "Growth" },
  { href: "/analytics/content", label: "Content" },
  { href: "/analytics/social", label: "Social Posts" },
  { href: "/analytics/campaigns", label: "Campaigns" },
  { href: "/analytics/outreach", label: "Outreach" },
];

export default function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const handleExport = () => {
    // Mock audit-logged report export action
    console.log("[Audit Trail Logging] Analytics Report Export Triggered.");
    alert("Analytics data export initiated (audit log record created).");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Unified reporting across growth, content, and outreach."
        actions={
          <div className="flex gap-2">
            <Button variant="outline">
              <Calendar className="mr-1 h-4 w-4" /> Last 30 days
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="mr-1 h-4 w-4" /> Export
            </Button>
          </div>
        }
      />
      <nav className="flex gap-1 border-b border-border/60">
        {tabs.map((t) => {
          const active = t.href === "/analytics"
            ? pathname === "/analytics"
            : pathname === t.href || pathname.startsWith(t.href + "/");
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
