"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { campaigns } from "@/lib/mock";
import { Badge } from "@/components/ui/badge";

export default function CampaignsAnalyticsPage() {
  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle>All campaigns</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-2 py-2">Campaign</th>
                <th className="px-2 py-2">Channel</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2 text-right">Sent</th>
                <th className="px-2 py-2 text-right">Replied</th>
                <th className="px-2 py-2 text-right">Reply rate</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id} className="border-t border-border/60">
                  <td className="px-2 py-3 font-medium">{c.name}</td>
                  <td className="px-2 py-3">
                    <Badge variant="outline">{c.channel}</Badge>
                  </td>
                  <td className="px-2 py-3">
                    <span className="capitalize">{c.status.toLowerCase()}</span>
                  </td>
                  <td className="px-2 py-3 text-right text-muted-foreground">{c.sent.toLocaleString()}</td>
                  <td className="px-2 py-3 text-right text-muted-foreground">{c.replied.toLocaleString()}</td>
                  <td className="px-2 py-3 text-right font-semibold">{c.replyRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
