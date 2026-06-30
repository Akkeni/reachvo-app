"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/app/stat-card";
import { Users, Eye, TrendingUp, FileText, Sparkles, UserPlus, Flame } from "lucide-react";
import { growthSeries } from "@/lib/mock";
import { postAnalytics } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";

const LineSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.LineSeries),
  { ssr: false }
);

export default function ContentGrowthPage() {
  const [filter, setFilter] = useState<"all" | "outliers" | "scheduled">("all");
  const posts = filter === "outliers" ? postAnalytics.filter((p) => p.outlier) : postAnalytics;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Followers" value="12,842" delta={4.2} icon={Users} />
        <StatCard label="Impressions" value="184k" delta={12.6} icon={Eye} />
        <StatCard label="Avg engagement" value="4.2%" delta={0.6} icon={TrendingUp} />
        <StatCard label="Posts published" value="47" delta={9} icon={FileText} />
        <StatCard label="Best post" value="12.8k" hint="impressions · outlier" icon={Sparkles} />
        <StatCard label="Followers gained" value="+612" hint="this month" icon={UserPlus} delta={18} />
      </div>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Audience trend</CardTitle></CardHeader>
        <CardContent className="min-h-[320px]">
          <LineSeries data={growthSeries} keys={[
            { key: "followers", color: "var(--primary)", label: "Followers" },
            { key: "impressions", color: "var(--chart-2)", label: "Impressions" },
            { key: "engagement", color: "var(--chart-3)", label: "Engagement" },
          ]} />
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Post performance</CardTitle>
          <div className="flex gap-1 rounded-md border border-border/60 p-0.5">
            {([
              ["all","All"],
              ["outliers","Outliers only"],
              ["scheduled","Scheduled"],
            ] as const).map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k)} className={cn("rounded px-2.5 py-1 text-xs transition-all", filter === k ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-y border-border/60 bg-muted/30 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Post</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Impressions</th>
                  <th className="px-4 py-3 text-right font-medium">Reactions</th>
                  <th className="px-4 py-3 text-right font-medium">Comments</th>
                  <th className="px-4 py-3 text-right font-medium">Reposts</th>
                  <th className="px-4 py-3 text-right font-medium">ER %</th>
                </tr>
              </thead>
              <tbody>
                {filter === "scheduled" ? (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">No scheduled posts yet. Plan content from the Calendar.</td></tr>
                ) : posts.map((p) => (
                  <tr key={p.id} className="border-b border-border/60 last:border-0 transition-all duration-200 hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{p.preview}</span>
                        {p.outlier && <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400"><Flame className="mr-1 h-3 w-3" />Outlier</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.date}</td>
                    <td className="px-4 py-3 text-right">{p.impressions.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{p.reactions}</td>
                    <td className="px-4 py-3 text-right">{p.comments}</td>
                    <td className="px-4 py-3 text-right">{p.reposts}</td>
                    <td className="px-4 py-3 text-right font-medium">{p.er}%</td>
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
