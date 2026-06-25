"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/outreach/linkedin", label: "LinkedIn campaigns" },
  { href: "/outreach/email", label: "Email campaigns" },
  { href: "/outreach/analytics", label: "Campaign analytics" },
];

export default function OutreachLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isNewCampaign = pathname === "/outreach/campaigns/new" || pathname.includes("/campaigns/new");

  if (isNewCampaign) {
    return <div className="py-2">{children}</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outreach"
        description="Multichannel campaigns with personalization, follow-ups & reply tracking."
        actions={
          <Button asChild className="bg-gradient-primary text-primary-foreground">
            <Link href="/outreach/campaigns/new">
              <Plus className="mr-1 h-4 w-4" /> New campaign
            </Link>
          </Button>
        }
      />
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
      <div>{children}</div>
    </div>
  );
}
