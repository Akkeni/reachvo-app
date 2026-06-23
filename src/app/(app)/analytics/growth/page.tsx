"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/app/stat-card";
import { LineSeries, AreaSeries } from "@/components/app/charts";
import { growthSeries } from "@/lib/mock";
import { Users, Eye, Heart } from "lucide-react";

export default function GrowthAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Followers" value="12,842" delta={4.2} icon={Users} />
        <StatCard label="Impressions" value="184k" delta={18.4} icon={Eye} />
        <StatCard label="Engagement" value="11.8k" delta={6.2} icon={Heart} />
      </div>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Audience trend</CardTitle>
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
          <CardTitle>Follower growth</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaSeries data={growthSeries} dataKey="followers" label="Followers" />
        </CardContent>
      </Card>
    </div>
  );
}
