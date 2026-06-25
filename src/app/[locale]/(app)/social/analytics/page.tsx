"use client";

import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { growthSeries } from "@/lib/mock";
import { postAnalytics } from "@/lib/crm-mock";
import { FileText, TrendingUp, Eye, Users } from "lucide-react";
import dynamic from "next/dynamic";

const AreaSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.AreaSeries),
  { ssr: false }
);

export default function SocialAnalyticsPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Posts Published" value="47" icon={FileText} delta={12} />
        <StatCard label="Avg Engagement Rate" value="4.2%" icon={TrendingUp} delta={0.6} />
        <StatCard label="Best Post Impressions" value="12,840" icon={Eye} />
        <StatCard label="Followers Gained" value="284" icon={Users} delta={18} />
      </div>

      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Engagement Rate Over Time</CardTitle>
          <Badge variant="outline">Last 30 days</Badge>
        </CardHeader>
        <CardContent>
          <AreaSeries data={growthSeries} dataKey="impressions" label="Impressions" />
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle>Posts performance</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border/60 bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Post</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Impressions</th>
                  <th className="px-4 py-3 font-medium">Reactions</th>
                  <th className="px-4 py-3 font-medium">Comments</th>
                  <th className="px-4 py-3 font-medium">Reposts</th>
                  <th className="px-4 py-3 font-medium">ER</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {postAnalytics.map((p) => (
                  <tr key={p.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3 font-medium">{p.preview}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.date}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.impressions.toLocaleString()}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.reactions}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.comments}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.reposts}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.er}%</td>
                    <td className="px-4 py-3">{p.outlier && <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400">🔥 Outlier</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
