"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { growthSeries } from "@/lib/mock";
import dynamic from "next/dynamic";

const AreaSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.AreaSeries),
  { ssr: false }
);

const BarSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.BarSeries),
  { ssr: false }
);

export default function CampaignAnalyticsPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Replies over time</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaSeries data={growthSeries} dataKey="engagement" label="Replies" color="var(--chart-2)" />
        </CardContent>
      </Card>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Sends vs replies</CardTitle>
        </CardHeader>
        <CardContent>
          <BarSeries 
            data={growthSeries.slice(-14)} 
            keys={[
              { key: "impressions", color: "var(--chart-1)", label: "Sent" },
              { key: "engagement", color: "var(--chart-2)", label: "Replied" },
            ]} 
          />
        </CardContent>
      </Card>
    </div>
  );
}
