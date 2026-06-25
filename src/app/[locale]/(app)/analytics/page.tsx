"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/app/stat-card";
import { growthSeries } from "@/lib/mock";
import { Users, TrendingUp, Send, MessageSquare, ArrowRight } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";

const AreaSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.AreaSeries),
  { ssr: false }
);

const quickLinks = [
  { href: "/analytics/growth", label: "Growth", desc: "Followers, impressions & engagement trend." },
  { href: "/analytics/content", label: "Content", desc: "Top posts, formats and hook performance." },
  { href: "/analytics/social", label: "Social Posts", desc: "Post-level analytics for LinkedIn." },
  { href: "/analytics/campaigns", label: "Campaigns", desc: "Outreach campaign-level performance." },
  { href: "/analytics/outreach", label: "Outreach", desc: "Replies, sends and pipeline progress." },
];

export default function AnalyticsOverviewPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Followers" value="12,842" delta={4.2} icon={Users} />
        <StatCard label="Avg Engagement Rate" value="4.2%" delta={0.6} icon={TrendingUp} />
        <StatCard label="Campaigns Sent" value="8,500" delta={12} icon={Send} />
        <StatCard label="Reply Rate" value="14.7%" delta={2.1} icon={MessageSquare} />
      </div>
      <Card className="border-border/60">
        <CardHeader><CardTitle>Followers & Impressions</CardTitle></CardHeader>
        <CardContent>
          <AreaSeries data={growthSeries} dataKey="followers" label="Followers" />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map((l) => (
          <Link key={l.href} href={l.href} className="group">
            <Card className="h-full border-border/60 transition hover:border-primary/60 hover:shadow-glow">
              <CardContent className="flex items-start justify-between p-5">
                <div>
                  <div className="text-sm font-semibold">{l.label}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{l.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
