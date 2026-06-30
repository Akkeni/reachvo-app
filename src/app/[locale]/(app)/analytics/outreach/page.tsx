"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/app/stat-card";
import { Link } from "@/i18n/navigation";
import { growthSeries } from "@/lib/mock";
import { Send, Reply, Percent, Calendar, Mail, Search, ArrowUpDown, ArrowRight } from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";

const AreaSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.AreaSeries),
  { ssr: false }
);

const BarSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.BarSeries),
  { ssr: false }
);

const campaigns = [
  { id: "cam1", name: "Q1 SaaS founders — connect + value", channel: "LinkedIn", status: "Active", enrolled: 2400, sent: 2128, replied: 318, replyRate: 14.9, bounceRate: 1.4, avgResponse: "18.4h" },
  { id: "cam2", name: "Outbound MKT — Series A leaders", channel: "Email", status: "Active", enrolled: 1850, sent: 1610, replied: 192, replyRate: 11.9, bounceRate: 2.1, avgResponse: "22.1h" },
  { id: "cam3", name: "VC intros — Q2 portfolio", channel: "LinkedIn", status: "Active", enrolled: 920, sent: 880, replied: 142, replyRate: 16.1, bounceRate: 0.4, avgResponse: "9.8h" },
  { id: "cam4", name: "Reactivation — cold leads", channel: "Email", status: "Paused", enrolled: 3100, sent: 1820, replied: 88, replyRate: 4.8, bounceRate: 3.6, avgResponse: "41h" },
  { id: "cam5", name: "Agency partner program", channel: "LinkedIn", status: "Active", enrolled: 640, sent: 540, replied: 71, replyRate: 13.1, bounceRate: 0.2, avgResponse: "12.6h" },
];

const repliesTrend = growthSeries.slice(-14).map((d) => ({ day: d.day, replies: Math.round(d.engagement / 8) }));
const sendsByCampaign = campaigns.map((c) => ({ day: c.name.split(" ")[0], sent: c.sent, replied: c.replied }));

export default function OutreachAnalyticsPage() {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<"replyRate" | "sent" | "replied" | "bounceRate">("replyRate");
  const [dir, setDir] = useState<"asc" | "desc">("desc");

  const rows = useMemo(() => {
    const f = campaigns.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()));
    return [...f].sort((a, b) => {
      const av = a[sortKey] as number, bv = b[sortKey] as number;
      return dir === "asc" ? av - bv : bv - av;
    });
  }, [search, sortKey, dir]);

  const totals = {
    sent: campaigns.reduce((s, c) => s + c.sent, 0),
    replied: campaigns.reduce((s, c) => s + c.replied, 0),
    avgReply: (campaigns.reduce((s, c) => s + c.replyRate, 0) / campaigns.length).toFixed(1),
    meetings: 47,
  };

  const toggle = (k: typeof sortKey) => {
    setSortKey(k);
    setDir(sortKey === k && dir === "desc" ? "asc" : "desc");
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total sent" value={totals.sent.toLocaleString()} icon={Send} delta={8.2} />
        <StatCard label="Total replies" value={totals.replied.toLocaleString()} icon={Reply} delta={4.6} />
        <StatCard label="Avg reply rate" value={`${totals.avgReply}%`} icon={Percent} delta={1.2} />
        <StatCard label="Meetings booked" value={String(totals.meetings)} icon={Calendar} delta={12} />
      </div>

      <Card className="border-border/60">
        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Campaign performance</CardTitle>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search campaigns…" className="h-8 w-64 pl-7" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-y border-border/60 bg-muted/30 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Campaign</th>
                  <th className="px-4 py-3 font-medium">Channel</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Enrolled</th>
                  <Sortable label="Sent" k="sent" active={sortKey} onClick={toggle} />
                  <Sortable label="Replied" k="replied" active={sortKey} onClick={toggle} />
                  <Sortable label="Reply rate" k="replyRate" active={sortKey} onClick={toggle} />
                  <Sortable label="Bounce" k="bounceRate" active={sortKey} onClick={toggle} />
                  <th className="px-4 py-3 font-medium">Avg response</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((c, idx) => (
                  <tr key={c.id} className={cn("border-b border-border/60 last:border-0 transition-all duration-200 hover:bg-muted/20", idx === 0 && "bg-primary/5")}>
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px]", c.channel === "LinkedIn" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400" : "bg-purple-500/15 text-purple-600 dark:text-purple-400")}>
                        {c.channel === "LinkedIn" ? <Linkedin className="h-3 w-3" /> : <Mail className="h-3 w-3" />} {c.channel}
                      </span>
                    </td>
                    <td className="px-4 py-3"><Badge className={c.status === "Active" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}>{c.status}</Badge></td>
                    <td className="px-4 py-3 text-right">{c.enrolled.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{c.sent.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{c.replied}</td>
                    <td className="px-4 py-3 text-right font-medium">{c.replyRate}%</td>
                    <td className="px-4 py-3 text-right">{c.bounceRate}%</td>
                    <td className="px-4 py-3">{c.avgResponse}</td>
                    <td className="px-4 py-3">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/outreach/campaigns`}>
                          View <ArrowRight className="ml-1 h-3 w-3" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader><CardTitle className="text-base">Replies over time (14d)</CardTitle></CardHeader>
          <CardContent><AreaSeries data={repliesTrend} dataKey="replies" label="Replies" color="var(--chart-2)" /></CardContent>
        </Card>
        <Card className="border-border/60">
          <CardHeader><CardTitle className="text-base">Sends vs replies per campaign</CardTitle></CardHeader>
          <CardContent>
            <BarSeries data={sendsByCampaign} keys={[
              { key: "sent", color: "var(--primary)", label: "Sent" },
              { key: "replied", color: "var(--chart-2)", label: "Replied" },
            ]} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Sortable({ label, k, active, onClick }: { label: string; k: any; active: any; onClick: (k: any) => void }) {
  return (
    <th className="px-4 py-3 text-right font-medium">
      <button onClick={() => onClick(k)} className={cn("inline-flex items-center gap-1 transition-all", active === k && "text-foreground")}>
        {label} <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );
}
