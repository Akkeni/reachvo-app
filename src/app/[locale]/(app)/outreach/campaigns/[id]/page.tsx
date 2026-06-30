"use client";

import { Fragment, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatCard } from "@/components/app/stat-card";
import { AreaSeries, BarSeries, Donut } from "@/components/app/charts";
import { insightsBundle, getCampaignDetail } from "@/lib/campaign-detail-mock";
import type { RecipientStatus } from "@/lib/campaign-detail-mock";
import { ThumbsUp, ThumbsDown, Meh, Flame } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Linkedin } from "@/components/icons/linkedin";
import {
  ArrowLeft, Pause, Play, Pencil, Trash2, Download, Search,
  Mail, Eye, MousePointerClick, Reply, AlertTriangle, UserMinus,
  Clock, CheckCircle2, XCircle, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const statusTone: Record<string, string> = {
  active: "bg-success/15 text-success",
  paused: "bg-warning/15 text-warning",
  draft: "bg-muted text-muted-foreground",
  completed: "bg-primary/20 text-primary",
};

const recipientTone: Record<RecipientStatus, string> = {
  Pending: "bg-muted text-muted-foreground",
  Sent: "bg-primary/10 text-primary",
  Delivered: "bg-primary/10 text-primary",
  Opened: "bg-primary/15 text-primary",
  Clicked: "bg-success/15 text-success",
  Replied: "bg-success/15 text-success",
  Bounced: "bg-destructive/15 text-destructive",
  Unsubscribed: "bg-warning/15 text-warning",
  Failed: "bg-destructive/15 text-destructive",
};

export default function CampaignDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [campaign, setCampaign] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("name");
  const [activityFilter, setActivityFilter] = useState<string>("all");

  const [recipientsPage, setRecipientsPage] = useState(1);
  const [recipientsLimit] = useState(50);
  const [recipientsTotal, setRecipientsTotal] = useState(0);

  const [activityPage, setActivityPage] = useState(1);
  const [activityLimit] = useState(50);
  const [activityTotal, setActivityTotal] = useState(0);

  const [realRecipients, setRealRecipients] = useState<any[]>([]);
  const [realActivities, setRealActivities] = useState<any[]>([]);

  useState(() => {
    async function loadCampaign() {
      try {
        const res = await fetch(`/api/campaigns/${id}?recipientsPage=${recipientsPage}&recipientsLimit=${recipientsLimit}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success) {
            setCampaign(json.data);
            setRealRecipients(json.data.recipients.items);
            setRecipientsTotal(json.data.recipients.total);
            setRealActivities(json.data.activity.items);
            setActivityTotal(json.data.activity.total);
          }
        }
      } catch (err) {
        console.error("Error loading campaign", err);
      } finally {
        setLoading(false);
      }
    }
    loadCampaign();
  });

  // Fetch recipients when query changes
  const fetchRecipients = async () => {
    try {
      const res = await fetch(`/api/campaigns/${id}/recipients?page=${recipientsPage}&limit=${recipientsLimit}&search=${search}&status=${statusFilter === 'all' ? '' : statusFilter}&sort=${sortBy}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setRealRecipients(json.data.items);
          setRecipientsTotal(json.data.total);
        }
      }
    } catch (err) {
      console.error("Error fetching recipients", err);
    }
  };

  // Fetch activity when query changes
  const fetchActivity = async () => {
    try {
      const res = await fetch(`/api/campaigns/${id}/timeline?page=${activityPage}&limit=${activityLimit}&filter=${activityFilter}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setRealActivities(json.data.items);
          setActivityTotal(json.data.total);
        }
      }
    } catch (err) {
      console.error("Error fetching activity", err);
    }
  };

  const togglePause = async () => {
    const nextStatus = campaign.status === "Active" ? "paused" : "active";
    try {
      const res = await fetch(`/api/campaigns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        setCampaign({ ...campaign, status: nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1) });
        toast.success(`Campaign ${nextStatus === "active" ? "resumed" : "paused"}`);
      }
    } catch (err) {
      toast.error("Failed to update campaign status");
    }
  };

  const showEmail = campaign?.channel === "email" || campaign?.channel === "multi";
  const showLinkedIn = campaign?.channel === "linkedin" || campaign?.channel === "multi";

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Campaign not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground">
          <Link href="/outreach"><ArrowLeft className="mr-1 h-4 w-4" /> Back to campaigns</Link>
        </Button>
        <div className="flex flex-col gap-4 border-b border-border/60 pb-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className={statusTone[campaign.status?.toLowerCase()] || "bg-muted text-muted-foreground hover:bg-muted"}>
                <span className="capitalize">{campaign.status}</span>
              </Badge>
              <Badge variant="outline" className="capitalize text-foreground">{campaign.channel}</Badge>
              {campaign.folder && <Badge variant="outline" className="text-muted-foreground">Folder · {campaign.folder}</Badge>}
            </div>
            <h1 className="mt-3 truncate text-2xl font-semibold tracking-tight md:text-3xl">{campaign.name}</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Created {new Date(campaign.createdAt).toLocaleDateString()} · Updated {new Date(campaign.updatedAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={togglePause}>
              {campaign.status === "Active" ? <><Pause className="mr-1 h-4 w-4" /> Pause</> : <><Play className="mr-1 h-4 w-4" /> Resume</>}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/outreach/campaigns/new"><Pencil className="mr-1 h-4 w-4" /> Edit</Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast.success("Report export started")}>
              <Download className="mr-1 h-4 w-4" /> Export
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                  <Trash2 className="mr-1 h-4 w-4" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this campaign?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes the campaign, its sequence, and all recipient progress. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={async () => {
                    try {
                      const res = await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
                      if (res.ok) {
                        toast.success("Campaign deleted");
                      }
                    } catch {
                      toast.error("Failed to delete campaign");
                    }
                  }} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      {/* Headline KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Enrolled" value={campaign.performance.enrolled.toLocaleString()} hint={`${campaign.performance.inQueue} in queue`} />
        <StatCard label="Dispatched" value={campaign.performance.dispatched.toLocaleString()} hint={`${campaign.performance.emailsSent} email · ${campaign.performance.linkedinActions} LinkedIn`} icon={Mail} />
        <StatCard label="Reply rate" value={`${Math.round(campaign.performance.replyRate)}%`} delta={2.4} hint={`${campaign.performance.replies} replies`} icon={Reply} />
        <StatCard label="Bounce rate" value={`${Math.round(campaign.performance.bounceRate)}%`} delta={-0.3} hint={`${campaign.performance.bounces} bounced`} icon={AlertTriangle} />
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="recipients">Recipients</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="border-border/60 lg:col-span-2">
              <CardHeader><CardTitle className="text-base">Performance metrics</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
                <Metric icon={Mail} label="Opens" value={campaign.performance.opens.toLocaleString()} sub={`${campaign.performance.openRate}% open`} />
                <Metric icon={MousePointerClick} label="Clicks" value={campaign.performance.clicks.toLocaleString()} sub={`${campaign.performance.ctr}% CTR · ${campaign.performance.ctor}% CTOR`} />
                <Metric icon={Reply} label="Replies" value={campaign.performance.replies.toLocaleString()} sub={`${campaign.performance.replyRate}% reply`} />
                <Metric icon={AlertTriangle} label="Bounces" value={campaign.performance.bounces.toLocaleString()} sub={`${campaign.performance.bounceRate}% bounce`} />
                <Metric icon={XCircle} label="Failed" value={campaign.performance.failed.toLocaleString()} sub="delivery errors" />
                <Metric icon={UserMinus} label="Unsubscribed" value={campaign.performance.unsubscribed.toLocaleString()} sub="opted out" />
                <Metric icon={Loader2} label="In queue" value={campaign.performance.inQueue.toLocaleString()} sub="pending send" />
                <Metric icon={Clock} label="Next send" value={campaign.performance.nextSendAt} sub="next batch" />
              </CardContent>
            </Card>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-base">Lifecycle progress</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {campaign.progress.map((p: any) => (
                  <div key={p.stage}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium">{p.stage}</span>
                      <span className="text-muted-foreground">{p.count.toLocaleString()} · {p.pct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-gradient-primary" style={{ width: `${p.pct}%` }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className={cn("grid gap-4", showEmail && showLinkedIn ? "lg:grid-cols-2" : "")}>
            {showEmail && campaign.email && (
              <Card className="border-border/60">
                <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                  <Mail className="h-4 w-4 text-primary" /><CardTitle className="text-base">Email performance</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
                  <Metric label="Sent" value={campaign.email.sent.toLocaleString()} />
                  <Metric label="Opens" value={`${campaign.email.opens.toLocaleString()}`} sub={`${campaign.email.openRate}%`} />
                  <Metric label="Clicks" value={`${campaign.email.clicks.toLocaleString()}`} sub={`${campaign.email.ctr}% CTR`} />
                  <Metric label="CTOR" value={`${campaign.email.ctor}%`} />
                  <Metric label="Replies" value={`${campaign.email.replies.toLocaleString()}`} sub={`${campaign.email.replyRate}%`} />
                  <Metric label="Bounces" value={`${(campaign.email.hardBounces + campaign.email.softBounces).toLocaleString()}`} sub={`${campaign.email.hardBounces} hard · ${campaign.email.softBounces} soft`} />
                  <Metric label="Failed" value={campaign.email.failed.toLocaleString()} />
                </CardContent>
              </Card>
            )}
            {showLinkedIn && campaign.linkedin && (
              <Card className="border-border/60">
                <CardHeader className="flex flex-row items-center gap-2 space-y-0">
                  <Linkedin className="h-4 w-4 text-primary" /><CardTitle className="text-base">LinkedIn performance</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3">
                  <Metric label="Invites sent" value={campaign.linkedin.invitesSent.toLocaleString()} />
                  <Metric label="Accepted" value={campaign.linkedin.invitesAccepted.toLocaleString()} sub={`${campaign.linkedin.acceptanceRate}%`} />
                  <Metric label="Messages" value={campaign.linkedin.messagesSent.toLocaleString()} />
                  <Metric label="Replies" value={campaign.linkedin.replies.toLocaleString()} />
                  <Metric label="Profile visits" value={campaign.linkedin.profileVisits.toLocaleString()} />
                  <Metric label="Follows" value={campaign.linkedin.follows.toLocaleString()} />
                  <Metric label="Failed actions" value={campaign.linkedin.failed.toLocaleString()} />
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* RECIPIENTS */}
        <TabsContent value="recipients" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">Recipients ({recipientsTotal})</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => { setSearch(e.target.value); setRecipientsPage(1); }} placeholder="Search prospects…" className="h-8 w-56 pl-7" />
                </div>
                <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setRecipientsPage(1); }}>
                  <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {(["Pending","Sent","Delivered","Opened","Clicked","Replied","Bounced","Unsubscribed","Failed"] as RecipientStatus[]).map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={sortBy} onValueChange={(val) => { setSortBy(val); setRecipientsPage(1); }}>
                  <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Sort: Name</SelectItem>
                    <SelectItem value="opens">Sort: Opens</SelectItem>
                    <SelectItem value="replies">Sort: Replies</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="h-8" onClick={fetchRecipients}>Search</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-y border-border/60 bg-muted/30 text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Prospect</th>
                      <th className="px-4 py-3 font-medium">Channel</th>
                      <th className="px-4 py-3 font-medium">Step</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Opens</th>
                      <th className="px-4 py-3 text-right font-medium">Clicks</th>
                      <th className="px-4 py-3 text-right font-medium">Replies</th>
                      <th className="px-4 py-3 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {realRecipients.length === 0 && (
                      <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">No recipients match these filters.</td></tr>
                    )}
                    {realRecipients.map((r) => (
                      <tr key={r.id} className="border-b border-border/60 last:border-0 hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <div className="font-medium">{r.name}</div>
                          <div className="text-xs text-muted-foreground">{r.email ?? r.linkedin}</div>
                        </td>
                        <td className="px-4 py-3"><Badge variant="outline">{r.channel}</Badge></td>
                        <td className="px-4 py-3 text-muted-foreground">{r.step}</td>
                        <td className="px-4 py-3"><Badge className={recipientTone[r.status as RecipientStatus] || "bg-muted text-muted-foreground"}>{r.status}</Badge></td>
                        <td className="px-4 py-3 text-right">{r.opens}</td>
                        <td className="px-4 py-3 text-right">{r.clicks}</td>
                        <td className="px-4 py-3 text-right">{r.replies}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {r.bounce && <span className="text-destructive">Bounce ({r.bounce.type}) — {r.bounce.reason}</span>}
                          {r.unsubscribed && <span className="text-warning">Unsubscribed</span>}
                          {r.error && !r.bounce && <span className="text-destructive">{r.error}</span>}
                          {r.scheduledAt && !r.bounce && !r.error && <span>Scheduled · {new Date(r.scheduledAt).toLocaleString()}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {recipientsTotal > recipientsLimit && (
                <div className="flex items-center justify-between p-4 border-t border-border/60">
                  <Button variant="outline" size="sm" onClick={() => setRecipientsPage(prev => Math.max(prev - 1, 1))} disabled={recipientsPage === 1}>Previous</Button>
                  <span className="text-xs text-muted-foreground">Page {recipientsPage} of {Math.ceil(recipientsTotal / recipientsLimit)}</span>
                  <Button variant="outline" size="sm" onClick={() => setRecipientsPage(prev => prev + 1)} disabled={recipientsPage * recipientsLimit >= recipientsTotal}>Next</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ACTIVITY */}
        <TabsContent value="activity" className="space-y-4">
          <Card className="border-border/60">
            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base">Activity timeline</CardTitle>
              <div className="flex items-center gap-2">
                <Select value={activityFilter} onValueChange={(val) => { setActivityFilter(val); setActivityPage(1); }}>
                  <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All events</SelectItem>
                    <SelectItem value="success">Successful</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="h-8" onClick={fetchActivity}>Filter</Button>
              </div>
            </CardHeader>
            <CardContent>
              {realActivities.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">No activity matches this filter.</div>
              ) : (
                <ol className="relative space-y-4 border-l border-border/60 pl-6">
                  {realActivities.map((a) => {
                    const Icon = a.status === "success" ? CheckCircle2 : a.status === "failed" ? XCircle : Clock;
                    const tone = a.status === "success" ? "text-success" : a.status === "failed" ? "text-destructive" : "text-warning";
                    return (
                      <li key={a.id} className="relative">
                        <span className={cn("absolute -left-[33px] grid h-5 w-5 place-items-center rounded-full border border-border/60 bg-background", tone)}>
                          <Icon className="h-3 w-3" />
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-medium">{a.prospect}</span>
                          <Badge variant="outline" className="text-[10px]">{a.channel}</Badge>
                          <Badge variant="outline" className="text-[10px]">{a.step}</Badge>
                          <span className="text-muted-foreground">— {a.action}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {new Date(a.timestamp).toLocaleString()}
                          {a.scheduledAt && ` · scheduled for ${new Date(a.scheduledAt).toLocaleString()}`}
                          {a.error && <span className="ml-1 text-destructive">· {a.error}</span>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
              {activityTotal > activityLimit && (
                <div className="flex items-center justify-between mt-4">
                  <Button variant="outline" size="sm" onClick={() => setActivityPage(prev => Math.max(prev - 1, 1))} disabled={activityPage === 1}>Previous</Button>
                  <span className="text-xs text-muted-foreground">Page {activityPage} of {Math.ceil(activityTotal / activityLimit)}</span>
                  <Button variant="outline" size="sm" onClick={() => setActivityPage(prev => prev + 1)} disabled={activityPage * activityLimit >= activityTotal}>Next</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* INSIGHTS */}
        <TabsContent value="insights" className="space-y-6">
          <InsightsTab campaignId={id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Metric({ icon: Icon, label, value, sub }: { icon?: any; label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
        {Icon && <Icon className="h-3 w-3" />} {label}
      </div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function InsightsTab({ campaignId }: { campaignId: string }) {
  const [range, setRange] = useState<"7d" | "14d" | "30d">("14d");
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useState(() => {
    async function loadInsights() {
      try {
        const res = await fetch(`/api/campaigns/${campaignId}/insights?range=${range}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success) {
            setInsights(json.data);
          }
        }
      } catch (err) {
        console.error("Error loading insights", err);
      } finally {
        setLoading(false);
      }
    }
    loadInsights();
  });

  if (loading || !insights) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const i = insights;
  const trend = range === "7d" ? i.trend7 : range === "30d" ? i.trend30 : i.trend14;
  const maxFunnel = Math.max(...(i.funnel || []).map((f: any) => f.sent), 1);
  const maxHeat = Math.max(...(i.heatmap?.values?.flat() || []), 1);
  const slots = ["Morning", "Midday", "Afternoon", "Evening"];
  const dayLabels = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const sentTotal = (i.sentiment?.positive || 0) + (i.sentiment?.neutral || 0) + (i.sentiment?.negative || 0);
  const pct = (n: number) => Math.round((n / (sentTotal || 1)) * 100);

  return (
    <div className="space-y-6">
      {/* Row 1 — Funnel */}
      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Step funnel</CardTitle>
          <Badge className="bg-success/15 text-success"><Flame className="mr-1 h-3 w-3" />Best: {i.funnel?.find((f: any) => f.best)?.step || "None"}</Badge>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 overflow-x-auto pb-2">
            {i.funnel?.map((f: any, idx: number) => {
              const w = `${20 + (f.sent / maxFunnel) * 80}%`;
              const bg = f.tone === "primary" ? "bg-gradient-primary" : f.tone === "danger" ? "bg-red-500/70" : "bg-muted-foreground/40";
              return (
                <div key={f.step} className="flex min-w-[140px] flex-1 items-end gap-2">
                  <div className="flex-1">
                    {f.drop !== undefined && idx > 0 && (
                      <div className="mb-1 text-[10px] font-medium text-red-500 dark:text-red-400">↓ {f.drop}% drop</div>
                    )}
                    <div className={cn("flex h-20 items-end rounded-md p-2 text-primary-foreground", f.best && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
                      <div className={cn("h-full rounded-md transition-all duration-200", bg)} style={{ width: w, minWidth: 12 }} />
                    </div>
                    <div className="mt-2 text-xs font-medium">{f.step}</div>
                    <div className="text-[11px] text-muted-foreground">{f.sent.toLocaleString()} sent · {f.replied} replies · <span className="text-foreground">{f.rate}%</span></div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Row 2 — Per-step + Channel breakdown */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader><CardTitle className="text-base">Per-step performance</CardTitle></CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-y border-border/60 bg-muted/30 text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Step</th>
                  <th className="px-4 py-2 font-medium">Type</th>
                  <th className="px-4 py-2 text-right font-medium">Sent</th>
                  <th className="px-4 py-2 text-right font-medium">Opened</th>
                  <th className="px-4 py-2 text-right font-medium">Replied</th>
                  <th className="px-4 py-2 text-right font-medium">Bounce</th>
                  <th className="px-4 py-2 text-right font-medium">Reply %</th>
                </tr>
              </thead>
              <tbody>
                {i.perStep && [...i.perStep].sort((a: any, b: any) => b.replyRate - a.replyRate).map((s: any, idx: number) => (
                  <tr key={s.step} className={cn("border-b border-border/60 last:border-0", idx === 0 && "bg-primary/5")}>
                    <td className="px-4 py-2.5 font-medium">
                      {idx === 0 && <Badge className="mr-2 bg-success/15 text-success">🔥 Best</Badge>}
                      {s.step}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px]", s.type === "LinkedIn" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400" : "bg-purple-500/15 text-purple-600 dark:text-purple-400")}>
                        {s.type === "LinkedIn" ? <Linkedin className="h-3 w-3" /> : <Mail className="h-3 w-3" />} {s.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">{s.sent.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right">{s.opened.toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-right">{s.replied}</td>
                    <td className="px-4 py-2.5 text-right">{s.bounce}</td>
                    <td className="px-4 py-2.5 text-right font-medium">{s.replyRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader><CardTitle className="text-base">Channel breakdown</CardTitle></CardHeader>
          <CardContent>
            {i.channels && (
              <Donut data={[
                { name: "LinkedIn", value: i.channels.linkedin?.sent || 0 },
                { name: "Email", value: i.channels.email?.sent || 0 },
              ]} colors={["#3b82f6", "#a855f7"]} />
            )}
            <div className="mt-4 space-y-2">
              {[
                { icon: Linkedin, label: "LinkedIn", color: "bg-blue-500/15 text-blue-600 dark:text-blue-400", data: i.channels?.linkedin || { sent: 0, replyRate: 0, bounceRate: 0 } },
                { icon: Mail, label: "Email", color: "bg-purple-500/15 text-purple-600 dark:text-purple-400", data: i.channels?.email || { sent: 0, replyRate: 0, bounceRate: 0 } },
              ].map((c) => (
                <div key={c.label} className="flex items-center justify-between rounded-md border border-border/60 p-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("grid h-7 w-7 place-items-center rounded-md", c.color)}><c.icon className="h-3.5 w-3.5" /></span>
                    <div>
                      <div className="text-sm font-medium">{c.label}</div>
                      <div className="text-[11px] text-muted-foreground">{c.data.sent.toLocaleString()} sends</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge className="bg-success/15 text-success">{c.data.replyRate}% reply</Badge>
                    <Badge variant="outline">{c.data.bounceRate}% bounce</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3 — Sentiment + Heatmap */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60">
          <CardHeader><CardTitle className="text-base">Reply sentiment</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <SentimentTile icon={ThumbsUp} label="Positive" value={i.sentiment?.positive || 0} pct={pct(i.sentiment?.positive || 0)} className="bg-success/15 text-success" />
              <SentimentTile icon={Meh} label="Neutral" value={i.sentiment?.neutral || 0} pct={pct(i.sentiment?.neutral || 0)} className="bg-muted text-muted-foreground" />
              <SentimentTile icon={ThumbsDown} label="Negative" value={i.sentiment?.negative || 0} pct={pct(i.sentiment?.negative || 0)} className="bg-destructive/15 text-destructive" />
            </div>
            <p className="text-[11px] text-muted-foreground">Sentiment detected via AI reply analysis.</p>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader><CardTitle className="text-base">Best send time</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-[80px_repeat(7,1fr)] gap-1 text-[11px]">
              <div />
              {dayLabels.map((d) => <div key={d} className="text-center text-muted-foreground">{d}</div>)}
              {slots.map((slot, si) => (
                <Fragment key={slot}>
                  <div className="flex items-center text-muted-foreground">{slot}</div>
                  {dayLabels.map((_, di) => {
                    const v = i.heatmap?.values?.[di]?.[si] || 0;
                    const intensity = v / (maxHeat || 1);
                    const isBest = di === i.heatmap?.bestDay && si === i.heatmap?.bestSlot;
                    return (
                      <div key={`${si}-${di}`}
                        className={cn("relative aspect-square rounded-sm transition-all duration-200", isBest && "ring-2 ring-primary")}
                        style={{ background: `color-mix(in oklch, var(--primary) ${Math.round(intensity*90+5)}%, transparent)` }}
                        title={`${dayLabels[di]} ${slot}: ${v} replies`}
                      >
                        {isBest && <span className="absolute inset-0 grid place-items-center text-[9px] font-semibold text-primary-foreground">Best</span>}
                      </div>
                    );
                  })}
                </Fragment>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span>Fewer</span>
              <div className="h-2 w-24 rounded-full bg-gradient-to-r from-primary/10 to-primary/90" />
              <span>More replies</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 4 — Trend */}
      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Engagement trend</CardTitle>
          <div className="flex gap-1 rounded-md border border-border/60 p-0.5">
            {(["7d","14d","30d"] as const).map((r) => (
              <button key={r} onClick={() => setRange(r)} className={cn("rounded px-2 py-0.5 text-[11px]", range === r ? "bg-muted text-foreground" : "text-muted-foreground")}>{r}</button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <div className="min-h-[220px]">
            {trend && (
              <BarSeries data={trend} keys={[
                { key: "replies", color: "var(--primary)", label: "Replies" },
                { key: "bounces", color: "var(--destructive)", label: "Bounces" },
              ]} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SentimentTile({ icon: Icon, label, value, pct, className }: { icon: any; label: string; value: number; pct: number; className: string }) {
  return (
    <div className={cn("rounded-lg p-4 text-center", className)}>
      <Icon className="mx-auto h-5 w-5" />
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      <div className="text-[11px] uppercase tracking-wide">{label} · {pct}%</div>
    </div>
  );
}

