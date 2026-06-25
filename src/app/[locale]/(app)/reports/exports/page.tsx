"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";

const rows = [
  { id: "e1", file: "campaigns-q2-2026.pdf", format: "PDF", date: "Jun 12, 2026", size: "1.2 MB", status: "Ready" },
  { id: "e2", file: "content-may-2026.csv", format: "CSV", date: "Jun 1, 2026", size: "284 KB", status: "Ready" },
  { id: "e3", file: "growth-h1-2026.pdf", format: "PDF", date: "May 28, 2026", size: "2.1 MB", status: "Ready" },
  { id: "e4", file: "outreach-weekly.csv", format: "CSV", date: "Jun 15, 2026", size: "96 KB", status: "Generating" },
];

export default function ExportsPage() {
  return (
    <Card className="border-border/60">
      <CardHeader><CardTitle>Export history</CardTitle></CardHeader>
      <CardContent className="p-0">
        <table className="w-full text-sm">
          <thead className="border-b border-border/60 bg-muted/40 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">File</th>
              <th className="px-4 py-3 font-medium">Format</th>
              <th className="px-4 py-3 font-medium">Generated</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border/60 last:border-0">
                <td className="px-4 py-3 font-medium">{r.file}</td>
                <td className="px-4 py-3"><Badge variant="outline">{r.format}</Badge></td>
                <td className="px-4 py-3 text-muted-foreground">{r.date}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.size}</td>
                <td className="px-4 py-3">
                  <Badge className={r.status === "Ready" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}>{r.status}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button size="sm" variant="ghost" disabled={r.status !== "Ready"} onClick={() => toast.success("Downloading…")}>
                    <Download className="mr-1 h-3.5 w-3.5" /> Download
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
