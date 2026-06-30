"use client";

import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/analytics", label: "Overview" },
  { href: "/analytics/outreach", label: "Outreach" },
  { href: "/analytics/content-growth", label: "Content & Growth" },
];

export default function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [range, setRange] = useState("30");
  const [compare, setCompare] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Unified reporting across growth, content, and outreach.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-md border border-border/60 px-2 py-1 bg-card">
            <Switch id="compare" checked={compare} onCheckedChange={setCompare} />
            <Label htmlFor="compare" className="text-xs text-muted-foreground cursor-pointer">Compare to previous</Label>
          </div>
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="h-9 w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="custom">Custom…</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline"><Download className="mr-1 h-4 w-4" /> Export</Button>
        </div>
      </div>
      <nav className="flex gap-1 border-b border-border/60">
        {tabs.map((t) => {
          const active = t.href === "/analytics"
            ? pathname === "/analytics"
            : pathname === t.href || pathname.startsWith(t.href + "/");
          return (
            <Link key={t.href} href={t.href}
              className={cn("border-b-2 px-3 py-2 text-sm transition-all",
                active ? "border-primary text-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {t.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
