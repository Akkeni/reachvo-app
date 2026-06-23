"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trendingTopics } from "@/lib/mock";
import { TrendingUp, TrendingDown } from "lucide-react";

export default function ViralTrendsPage() {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {trendingTopics.map((t) => {
        const up = t.growth >= 0;
        return (
          <Card key={t.topic} className="border-border/60">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-base font-semibold">{t.topic}</div>
                <Badge variant="outline" className={up ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}>
                  {up ? <TrendingUp className="mr-1 h-3 w-3" /> : <TrendingDown className="mr-1 h-3 w-3" />}
                  {t.growth >= 0 ? "+" : ""}{t.growth}%
                </Badge>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">{t.posts.toLocaleString()} posts in last 7 days</div>
              <div className="mt-3 h-1.5 rounded-full bg-muted">
                <div className="h-1.5 rounded-full bg-gradient-primary" style={{ width: `${Math.min(100, Math.max(8, t.posts / 50))}%` }} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
