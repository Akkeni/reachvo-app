"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatCard } from "@/components/app/stat-card";
import { AreaSeries, BarSeries } from "@/components/app/charts";
import {
  ArrowLeft, Mail, RefreshCw, Search,
  ShieldCheck, ShieldAlert, CheckCircle2, XCircle, Clock, AlertTriangle, Inbox,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getWarmupDetail } from "@/lib/warmup-detail-mock";

const statusTone: Record<string, string> = {
  Active: "bg-success/15 text-success",
  Paused: "bg-muted text-muted-foreground",
  Warming: "bg-primary/15 text-primary",
  "Needs attention": "bg-destructive/15 text-destructive",
};

export default function WarmupDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const initial = useMemo(() => getWarmupDetail(id), [id]);
  const [account, setAccount] = useState(initial);
  const [range, setRange] = useState("30");
  const [config, setConfig] = useState(initial.config);
  const [search, setSearch] = useState("");
  const [actFilter, setActFilter] = useState<string>("all");

  const projection = useMemo(() => {
    const days = 14;
    return Array.from({ length: days }, (_, i) => ({
      day: `D${i + 1}`,
      volume: Math.min(config.maxDaily, config.initialDaily + i * config.rampUp),
    }));
  }, [config]);

  const filteredActivity = account.activity.filter(
    (a) =>
      (actFilter === "all" || a.type === actFilter) &&
      (search === "" || `${a.recipient} ${a.description}`.toLowerCase().includes(search.toLowerCase()))
  );

  const visibleHistory = account.history.slice(-parseInt(range, 10));

  const dnsTone = (s: string) =>
    s === "Valid" ? "text-success" : s === "Pending" ? "text-warning" : "text-destructive";
  const DnsIcon = (s: string) => (s === "Valid" ? ShieldCheck : ShieldAlert);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground">
          <Link href="/warmup"><ArrowLeft className="mr-1 h-4 w-4" /> Back to warmup</Link>
        </Button>
        <div className="flex flex-col gap-4 border-b border-border/60 pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-md bg-muted text-primary">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={statusTone[account.status]}>{account.status}</Badge>
                <Badge variant="outline">{account.provider}</Badge>
              </div>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">{account.email}</h1>
              <p className="text-xs text-muted-foreground">{account.displayName} · Last activity {account.lastActivity}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border border-border/60 px-4 py-2">
            <div className="text-right">
              <div className="text-sm font-medium">Warmup {account.enabled ? "enabled" : "paused"}</div>
              <div className="text-xs text-muted-foreground">Toggle to {account.enabled ? "pause" : "resume"} automation</div>
            </div>
            <Switch
              checked={account.enabled}
              onCheckedChange={(v) => {
                setAccount({ ...account, enabled: v });
                toast.success(`Warmup ${v ? "enabled" : "paused"}`);
              }}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reputation" value={`${account.stats.reputationScore}/100`} hint={account.stats.reputationLevel} icon={ShieldCheck} delta={account.health.deliverabilityTrend} />
        <StatCard label="Inbox placement" value={`${account.stats.inboxRate}%`} hint="last 30 days" icon={Inbox} delta={account.health.deliverabilityTrend} />
        <StatCard label="Reply rate" value={`${account.stats.replyRate}%`} hint={`${account.stats.totalReplies} replies`} delta={account.health.replyTrend} />
        <StatCard label="Spam rate" value={`${account.stats.spamRate}%`} hint={`${account.stats.spamPlaced} in spam`} icon={AlertTriangle} delta={account.health.spamTrend} />
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
          <TabsTrigger value="dns">Domain auth</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Warmup history</CardTitle>
              <Select value={range} onValueChange={setRange}>
                <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="14">Last 14 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="grid gap-6 lg:grid-cols-2">
              <div>
                <div className="mb-2 text-xs uppercase text-muted-foreground">Daily volume</div>
                <BarSeries data={visibleHistory} keys={[
                  { key: "sent", color: "var(--primary)", label: "Sent" },
                  { key: "replies", color: "var(--success)", label: "Replies" },
                  { key: "spam", color: "var(--destructive)", label: "Spam" },
                ]} />
              </div>
              <div>
                <div className="mb-2 text-xs uppercase text-muted-foreground">Reputation trend</div>
                <AreaSeries data={visibleHistory} dataKey="reputation" color="var(--success)" label="Reputation" />
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border-border/60 lg:col-span-2">
              <CardHeader><CardTitle className="text-base">Provider breakdown</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {account.providerBreakdown.map((p) => (
                  <div key={p.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground">Inbox {p.inbox}% · Promo {p.promotions}% · Spam {p.spam}%</span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-success" style={{ width: `${p.inbox}%` }} />
                      <div className="h-full bg-warning" style={{ width: `${p.promotions}%` }} />
                      <div className="h-full bg-destructive" style={{ width: `${p.spam}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-base">Lifetime</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <Row label="Emails sent" value={account.stats.lifetime.sent.toLocaleString()} />
                <Row label="Replies received" value={account.stats.lifetime.replies.toLocaleString()} />
                <Row label="Spam recovered" value={account.stats.lifetime.recovered.toLocaleString()} />
                <Row label="Reply rate" value={`${account.stats.replyRate}%`} />
                <Row label="Inbox rate" value={`${account.stats.inboxRate}%`} />
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/60">
            <CardHeader><CardTitle className="text-base">Health & recommendations</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <Badge className={account.health.overall === "Healthy" ? "bg-success/15 text-success" : account.health.overall === "Watch" ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"}>
                  {account.health.overall}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Deliverability {account.health.deliverabilityTrend >= 0 ? "+" : ""}{account.health.deliverabilityTrend}% · Replies {account.health.replyTrend >= 0 ? "+" : ""}{account.health.replyTrend}% · Spam {account.health.spamTrend >= 0 ? "+" : ""}{account.health.spamTrend}%
                </span>
              </div>
              {account.health.warnings.length > 0 && (
                <ul className="space-y-1 text-sm">
                  {account.health.warnings.map((w) => (
                    <li key={w} className="flex items-start gap-2 text-warning"><AlertTriangle className="mt-0.5 h-4 w-4" />{w}</li>
                  ))}
                </ul>
              )}
              <ul className="space-y-1 text-sm text-muted-foreground">
                {account.health.recommendations.map((r) => (
                  <li key={r} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 text-primary" />{r}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CONFIG */}
        <TabsContent value="config" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader><CardTitle className="text-base">Warmup configuration</CardTitle></CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="initial">Initial daily target</Label>
                  <Input id="initial" type="number" value={config.initialDaily} onChange={(e) => setConfig({ ...config, initialDaily: Number(e.target.value) })} />
                  <p className="text-xs text-muted-foreground">Number of warmup emails sent on day 1.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ramp">Daily ramp-up</Label>
                  <Input id="ramp" type="number" value={config.rampUp} onChange={(e) => setConfig({ ...config, rampUp: Number(e.target.value) })} />
                  <p className="text-xs text-muted-foreground">Additional emails added each day.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="max">Maximum daily limit</Label>
                  <Input id="max" type="number" value={config.maxDaily} onChange={(e) => setConfig({ ...config, maxDaily: Number(e.target.value) })} />
                  <p className="text-xs text-muted-foreground">Cap once the ramp stabilizes.</p>
                </div>
                <Button className="bg-gradient-primary text-primary-foreground" onClick={() => toast.success("Configuration saved")}>Save configuration</Button>
              </div>
              <div>
                <div className="mb-2 text-xs uppercase text-muted-foreground">Projected 14-day ramp</div>
                <AreaSeries data={projection} dataKey="volume" label="Daily sends" />
                <p className="mt-2 text-xs text-muted-foreground">Preview reflects the values above before saving.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* DNS */}
        <TabsContent value="dns" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Domain authentication</CardTitle>
              <Button variant="outline" size="sm" onClick={() => toast.success("Re-checking DNS records…")}><RefreshCw className="mr-1 h-4 w-4" /> Re-check</Button>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              {account.dns.map((d) => {
                const Icon = DnsIcon(d.status);
                return (
                  <div key={d.record} className="rounded-md border border-border/60 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className={cn("h-4 w-4", dnsTone(d.status))} />
                        <span className="text-sm font-semibold">{d.record}</span>
                      </div>
                      <Badge variant="outline" className={dnsTone(d.status)}>{d.status}</Badge>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{d.description}</div>
                    <div className="mt-2 truncate rounded bg-muted/40 px-2 py-1 font-mono text-[11px]">{d.validation}</div>
                    <div className="mt-2 text-[11px] text-muted-foreground">Checked {d.checkedAt}</div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ACTIVITY */}
        <TabsContent value="activity" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">Warmup activity</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search activity…" className="h-8 w-56 pl-7" />
                </div>
                <Select value={actFilter} onValueChange={setActFilter}>
                  <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All events</SelectItem>
                    {["Sent","Reply","Spam","Recovered","Inbox","Queued"].map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {filteredActivity.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">No activity matches these filters.</div>
              ) : (
                <ol className="relative space-y-4 border-l border-border/60 pl-6">
                  {filteredActivity.map((a) => {
                    const Icon = a.status === "success" ? CheckCircle2 : a.status === "failed" ? XCircle : a.status === "warning" ? AlertTriangle : Clock;
                    const tone =
                      a.status === "success" ? "text-success" :
                      a.status === "failed" ? "text-destructive" :
                      a.status === "warning" ? "text-warning" : "text-primary";
                    return (
                      <li key={a.id} className="relative">
                        <span className={cn("absolute -left-[33px] grid h-5 w-5 place-items-center rounded-full border border-border/60 bg-background", tone)}>
                          <Icon className="h-3 w-3" />
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <Badge variant="outline" className="text-[10px]">{a.type}</Badge>
                          <span className="font-medium">{a.recipient}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">{a.timestamp} · {a.description}</div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
