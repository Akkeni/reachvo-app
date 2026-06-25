"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { topPosts } from "@/lib/mock";

export default function ContentReportsPage() {
  return (
    <Card className="border-border/60">
      <CardHeader><CardTitle>Content performance reports</CardTitle></CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border/60 bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Post Preview</th>
                <th className="px-4 py-3 font-medium">Impressions</th>
                <th className="px-4 py-3 font-medium">Likes</th>
                <th className="px-4 py-3 font-medium">Comments</th>
                <th className="px-4 py-3 font-medium">Shares</th>
                <th className="px-4 py-3 font-medium">Report Date</th>
              </tr>
            </thead>
            <tbody>
              {topPosts.map((p) => (
                <tr key={p.id} className="border-b border-border/60 last:border-0">
                  <td className="max-w-xs px-4 py-3 font-medium">{p.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.impressions.toLocaleString()}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.likes.toLocaleString()}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.comments}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.shares}</td>
                  <td className="px-4 py-3 text-muted-foreground">Jun 12, 2026</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
