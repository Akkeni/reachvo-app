"use client";

import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users, Eye, MessageSquare, ShieldCheck, Sparkles, Plus, ArrowRight,
  CheckSquare, CalendarDays, PenSquare, Send, FileText, BarChart3
} from "lucide-react";
import { growthSeries, topPosts, campaigns, activity, recommendations } from "@/lib/mock";
import { tasks, scheduledPosts } from "@/lib/crm-mock";
import { Link } from "@/i18n/navigation";
import { useUser } from "@/hooks/use-user";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";

const AreaSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.AreaSeries),
  { ssr: false }
);

export default function DashboardPage() {
  const { user, loading } = useUser();
  const t = useTranslations("Dashboard");
  const greetingName = loading ? "" : user?.fullName ? `, ${user.fullName}` : "";

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("welcome", { name: greetingName })}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/viral">{t("discoverViral")}</Link>
            </Button>
            <Button asChild className="bg-gradient-primary text-primary-foreground">
              <Link href="/social/compose">
                <Plus className="mr-1 h-4 w-4" /> {t("newPost")}
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Followers" value="12,842" delta={4.2} icon={Users} hint="+184 last 24h" />
        <StatCard label="Impressions (30d)" value="184,210" delta={18.4} icon={Eye} hint="+38% vs prev. 30d" />
        <StatCard label="Reply rate" value="14.7%" delta={2.1} icon={MessageSquare} hint="Across 3 active campaigns" />
        <StatCard label="Deliverability" value="94 / 100" delta={3} icon={ShieldCheck} hint="Avg across 4 inboxes" />
      </div>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Quick actions</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/social/compose", label: "New Post", icon: PenSquare },
            { href: "/outreach/campaigns/new", label: "New Campaign", icon: Send },
            { href: "/reports", label: "View Reports", icon: FileText },
            { href: "/analytics", label: "View Analytics", icon: BarChart3 },
          ].map((q) => (
            <Button key={q.href} asChild variant="outline" className="justify-between">
              <Link href={q.href}>
                <span className="flex items-center gap-2"><q.icon className="h-4 w-4 text-primary" /> {q.label}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Audience growth</CardTitle>
            <Badge variant="outline">Last 30 days</Badge>
          </CardHeader>
          <CardContent>
            <AreaSeries data={growthSeries} dataKey="followers" label="Followers" />
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> AI Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.slice(0, 3).map((r) => (
              <div key={r.id} className="rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{r.title}</div>
                  <Badge variant="outline" className="border-success/40 text-success">{r.impact}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{r.detail}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Top performing posts</CardTitle>
            <Link href="/analytics/content-growth" className="text-xs text-primary hover:underline">
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-2 py-2 font-medium">Post</th>
                    <th className="px-2 py-2 font-medium">Impressions</th>
                    <th className="px-2 py-2 font-medium">Likes</th>
                    <th className="px-2 py-2 font-medium">Comments</th>
                  </tr>
                </thead>
                <tbody>
                  {topPosts.map((p) => (
                    <tr key={p.id} className="border-t border-border/60">
                      <td className="px-2 py-3 font-medium">{p.title}</td>
                      <td className="px-2 py-3 text-muted-foreground">{p.impressions.toLocaleString("en-US")}</td>
                      <td className="px-2 py-3 text-muted-foreground">{p.likes.toLocaleString("en-US")}</td>
                      <td className="px-2 py-3 text-muted-foreground">{p.comments}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>Active campaigns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {campaigns.filter((c) => c.status === "Active").map((c) => (
              <div key={c.id} className="rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{c.channel}</Badge>
                  <Badge className="bg-success/15 text-success">{c.status}</Badge>
                </div>
                <div className="mt-2 text-sm font-medium leading-snug">{c.name}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {c.sent} sent · {c.replyRate}% reply
                </div>
              </div>
            ))}
            <Button variant="outline" asChild className="w-full">
              <Link href="/outreach">
                All campaigns <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60 lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2"><CheckSquare className="h-4 w-4 text-primary" /> Tasks & Follow-ups</CardTitle>
            <Link href="/crm/tasks" className="text-xs text-primary hover:underline">View all tasks →</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {tasks.slice(0, 3).map((t) => (
              <div key={t.id} className="flex items-center gap-3 rounded-md border border-border/60 p-3">
                <span className={cn("h-2.5 w-2.5 rounded-full", t.status === "overdue" ? "bg-red-500" : t.status === "today" ? "bg-amber-500" : "bg-muted-foreground/60")} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{t.contact}</div>
                  <div className="truncate text-xs text-muted-foreground">{t.title}</div>
                </div>
                <div className="text-xs text-muted-foreground">{t.due}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" /> Upcoming Posts</CardTitle>
          <Link href="/social/calendar" className="text-xs text-primary hover:underline">View Calendar →</Link>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {scheduledPosts.filter((p) => p.status === "scheduled" || p.status === "draft").slice(0, 3).map((p) => (
              <div key={p.id} className="w-72 shrink-0 rounded-lg border border-border/60 p-3">
                <Badge variant="outline" className={cn(p.status === "scheduled" ? "border-blue-500/40 text-blue-600 dark:text-blue-400" : "")}>{p.status}</Badge>
                <p className="mt-2 line-clamp-3 text-sm">{p.content}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{p.account}</span>
                  <span>Jun {p.date}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60">
            {activity.map((a) => (
              <li key={a.id} className="flex items-start justify-between py-3">
                <div className="text-sm">{a.text}</div>
                <div className="text-xs text-muted-foreground">{a.time}</div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
