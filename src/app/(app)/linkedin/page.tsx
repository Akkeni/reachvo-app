"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/app/stat-card";
import { growthSeries, trendingTopics } from "@/lib/mock";
import { Badge } from "@/components/ui/badge";
import { Users, Heart, Eye, MessageSquare } from "lucide-react";
import dynamic from "next/dynamic";

const LineSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.LineSeries),
  { ssr: false }
);

const BarSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.BarSeries),
  { ssr: false }
);

export default function LinkedInOverviewPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Followers" value="12,842" delta={4.2} icon={Users} />
        <StatCard label="Impressions" value="184k" delta={18} icon={Eye} />
        <StatCard label="Engagement rate" value="6.4%" delta={1.1} icon={Heart} />
        <StatCard label="Profile views" value="2,184" delta={-2.3} icon={MessageSquare} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader>
            <CardTitle>Growth, impressions & engagement</CardTitle>
          </CardHeader>
          <CardContent>
            <LineSeries
              data={growthSeries}
              keys={[
                { key: "followers", color: "var(--chart-1)", label: "Followers" },
                { key: "impressions", color: "var(--chart-2)", label: "Impressions" },
                { key: "engagement", color: "var(--chart-3)", label: "Engagement" },
              ]}
            />
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>Trending in your network</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {trendingTopics.slice(0, 6).map((t) => (
              <div key={t.topic} className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-sm">
                <span className="font-medium">{t.topic}</span>
                <Badge variant="outline" className={t.growth >= 0 ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}>
                  {t.growth >= 0 ? "+" : ""}{t.growth}%
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Impressions by day</CardTitle>
        </CardHeader>
        <CardContent>
          <BarSeries data={growthSeries} keys={[{ key: "impressions", color: "var(--chart-1)", label: "Impressions" }]} />
        </CardContent>
      </Card>
    </div>
  );
}
