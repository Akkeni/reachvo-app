"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarSeries } from "@/components/app/charts";
import { growthSeries, topPosts } from "@/lib/mock";

export default function ContentAnalyticsPage() {
  return (
    <div className="space-y-6">
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Impressions by day</CardTitle>
        </CardHeader>
        <CardContent>
          <BarSeries
            data={growthSeries}
            keys={[{ key: "impressions", color: "var(--chart-1)", label: "Impressions" }]}
          />
        </CardContent>
      </Card>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Top performing posts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-2 py-2">Post</th>
                  <th className="px-2 py-2 text-right">Impressions</th>
                  <th className="px-2 py-2 text-right">Likes</th>
                  <th className="px-2 py-2 text-right">Comments</th>
                  <th className="px-2 py-2 text-right">Shares</th>
                </tr>
              </thead>
              <tbody>
                {topPosts.map((p) => (
                  <tr key={p.id} className="border-t border-border/60">
                    <td className="px-2 py-3 font-medium max-w-xs sm:max-w-md truncate">{p.title}</td>
                    <td className="px-2 py-3 text-right text-muted-foreground">{p.impressions.toLocaleString()}</td>
                    <td className="px-2 py-3 text-right text-muted-foreground">{p.likes.toLocaleString()}</td>
                    <td className="px-2 py-3 text-right text-muted-foreground">{p.comments.toLocaleString()}</td>
                    <td className="px-2 py-3 text-right text-muted-foreground">{p.shares.toLocaleString()}</td>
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
