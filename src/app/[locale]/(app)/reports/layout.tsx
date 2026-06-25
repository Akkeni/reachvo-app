"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Download, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/reports", label: "Summary" },
  { href: "/reports/campaigns", label: "Campaign Reports" },
  { href: "/reports/content", label: "Content Reports" },
  { href: "/reports/exports", label: "Export History" },
];

export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Generate and export performance reports."
        actions={
          <div className="flex gap-2">
            <Button variant="outline"><Download className="mr-1 h-4 w-4" /> Export All</Button>
            <Button className="bg-gradient-primary text-primary-foreground"><Plus className="mr-1 h-4 w-4" /> New Report</Button>
          </div>
        }
      />
      <nav className="flex gap-1 border-b border-border/60">
        {tabs.map((t) => {
          const active = t.href === "/reports"
            ? pathname === "/reports"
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
