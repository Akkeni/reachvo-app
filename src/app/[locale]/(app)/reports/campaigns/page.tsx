"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { campaigns } from "@/lib/mock";
import { Search, FileText } from "lucide-react";
import { toast } from "sonner";

export default function CampaignReportsPage() {
  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle>Campaign performance reports</CardTitle>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Filter campaigns…" className="h-8 w-56 pl-7" />
          </div>
          <Button size="sm" className="bg-gradient-primary text-primary-foreground" onClick={() => toast.success("Report generation queued")}>
            <FileText className="mr-1 h-3.5 w-3.5" /> Generate Report
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border/60 bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Campaign</th>
                <th className="px-4 py-3 font-medium">Channel</th>
                <th className="px-4 py-3 font-medium">Sent</th>
                <th className="px-4 py-3 font-medium">Reply Rate</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Generated</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{c.channel}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{c.sent.toLocaleString()}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.replyRate}%</td>
                  <td className="px-4 py-3"><Badge className={c.status === "Active" ? "bg-success/15 text-success" : "bg-muted text-foreground"}>{c.status}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">Jun 10, 2026</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
