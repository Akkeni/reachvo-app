"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/warmup", label: "Warmup", exact: true },
  { href: "/warmup/deliverability", label: "Deliverability" },
];

export default function WarmupLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const handleConnectInbox = () => {
    // Mock connecting inbox action
    alert("Inbox connection flow triggered. Connect your Google/Gmail or Microsoft 365 inbox.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email Warmup"
        description="Automatically warm inboxes to protect sender reputation and inbox placement."
        actions={
          <Button onClick={handleConnectInbox} className="bg-gradient-primary text-primary-foreground">
            <Plus className="mr-1 h-4 w-4" /> Connect inbox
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
