"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Bookmark, Flame, TrendingUp } from "lucide-react";
import { toast } from "sonner";

const tabs = [
  { href: "/viral", label: "Viral feed", icon: Flame, exact: true },
  { href: "/viral/trends", label: "Trending topics", icon: TrendingUp },
  { href: "/viral/saved", label: "Saved", icon: Bookmark },
];

export default function ViralLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const handleFilterClick = () => {
    toast.info("Filtering viral database by your workspace industries...");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Viral Finder"
        description="What's working right now — across creators, niches, and topics."
        actions={
          <Button variant="outline" onClick={handleFilterClick}>
            Industry filter
          </Button>
        }
      />
      <nav className="flex gap-1 border-b border-border/60">
        {tabs.map((t) => {
          const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors",
                active
                  ? "border-primary text-foreground font-medium"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </Link>
          );
        })}
      </nav>
      <div>{children}</div>
    </div>
  );
}
