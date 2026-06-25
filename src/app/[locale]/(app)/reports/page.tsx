"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/app/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Download, Clock, BarChart3, Calendar } from "lucide-react";
import { toast } from "sonner";

const recent = [
  { id: "r1", title: "Q2 Campaign Performance", date: "Jun 12, 2026", type: "Campaign", status: "Ready" },
  { id: "r2", title: "May Content Performance", date: "Jun 1, 2026", type: "Content", status: "Ready" },
  { id: "r3", title: "H1 Growth Summary", date: "May 28, 2026", type: "Growth", status: "Ready" },
  { id: "r4", title: "Weekly Outreach Digest", date: "Jun 15, 2026", type: "Campaign", status: "Generating" },
];

const typeColor: Record<string, string> = {
  Campaign: "border-blue-500/40 text-blue-600 dark:text-blue-400",
  Content: "border-violet-500/40 text-violet-600 dark:text-violet-400",
  Growth: "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
};

export default function ReportsSummaryPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reports Generated" value="12" icon={FileText} />
        <StatCard label="Last Export" value="2 days ago" icon={Clock} />
        <StatCard label="Avg Open Rate" value="38%" icon={BarChart3} delta={4.2} />
        <StatCard label="Data Range" value="Last 90 days" icon={Calendar} />
      </div>
      <Card className="border-border/60">
        <CardHeader><CardTitle>Recent Reports</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recent.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-md border border-border/60 p-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-muted"><FileText className="h-4 w-4" /></div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{r.title}</div>
                  <div className="text-xs text-muted-foreground">Generated {r.date}</div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant="outline" className={typeColor[r.type]}>{r.type}</Badge>
                <Badge className={r.status === "Ready" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}>{r.status}</Badge>
                <Button size="sm" variant="outline" onClick={() => toast.success("Downloading PDF…")}>
                  <Download className="mr-1 h-3.5 w-3.5" /> Download PDF
                </Button>
                <Button size="sm" variant="ghost">View</Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
