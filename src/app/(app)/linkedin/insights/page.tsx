"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { recommendations } from "@/lib/mock";
import { Sparkles } from "lucide-react";

export default function LinkedInInsightsPage() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {recommendations.map((r) => (
        <Card key={r.id} className="border-border/60">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" /> {r.title}
            </CardTitle>
            <Badge variant="outline" className="border-success/40 text-success">
              {r.impact}
            </Badge>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{r.detail}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
