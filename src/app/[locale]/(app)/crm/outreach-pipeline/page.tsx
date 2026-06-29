"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Search, Users } from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { pipelineCards, pipelineStages } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";

const stageColors: Record<string, { border: string; segment: string }> = {
  prospect:     { border: "border-l-muted-foreground/40",                segment: "bg-muted-foreground/40" },
  invited:      { border: "border-l-blue-500",                           segment: "bg-blue-500" },
  connected:    { border: "border-l-purple-500",                         segment: "bg-purple-500" },
  in_sequence:  { border: "border-l-indigo-500",                         segment: "bg-indigo-500" },
  replied:      { border: "border-l-amber-500",                          segment: "bg-amber-500" },
  meeting:      { border: "border-l-emerald-500",                        segment: "bg-emerald-500" },
  won:          { border: "border-l-emerald-600",                        segment: "bg-emerald-600" },
  lost:         { border: "border-l-red-500",                            segment: "bg-red-500" },
};

// Mock channel & campaign mapping
const cardChannel: Record<string, "linkedin" | "email"> = {
  p1: "linkedin", p2: "linkedin", p3: "email", p4: "linkedin", p5: "email",
  p6: "email",    p7: "linkedin", p8: "linkedin", p9: "email", p10: "email",
  p11: "linkedin", p12: "linkedin", p13: "email", p14: "linkedin",
  p15: "linkedin", p16: "linkedin", p17: "email", p18: "linkedin",
  p19: "email", p20: "linkedin",
};

function Column({ title, headerClass, count, children }: { title: string; headerClass: string; count: number; children: React.ReactNode }) {
  return (
    <div className="w-72 shrink-0 space-y-3">
      <div className={cn("flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold", headerClass)}>
        <span>{title}</span>
        <Badge variant="outline" className="bg-background">{count}</Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Pcard({ c }: { c: (typeof pipelineCards)[number] }) {
  const ch = cardChannel[c.id] ?? "linkedin";
  const accent = stageColors[c.stage]?.border ?? "border-l-muted";
  return (
    <Card className={cn("group border-border/60 border-l-4 transition-all duration-200 hover:shadow-md hover:border-primary/40", accent)}>
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <Avatar className="h-8 w-8"><AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{c.initials}</AvatarFallback></Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{c.name}</div>
            <div className="truncate text-xs text-muted-foreground">{c.company}</div>
          </div>
          <span
            className={cn(
              "grid h-6 w-6 place-items-center rounded-md",
              ch === "linkedin" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400" : "bg-purple-500/15 text-purple-600 dark:text-purple-400",
            )}
            title={ch === "linkedin" ? "LinkedIn" : "Email"}
          >
            {ch === "linkedin" ? <Linkedin className="h-3 w-3" /> : <Mail className="h-3 w-3" />}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <Badge variant="outline" className="font-normal">{c.campaign}</Badge>
          <span className="text-muted-foreground">{c.days}d ago</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function OutreachPipelinePage() {
  const [search, setSearch] = useState("");
  const [campaign, setCampaign] = useState("all");

  const campaigns = useMemo(() => Array.from(new Set(pipelineCards.map((c) => c.campaign))), []);
  const filtered = pipelineCards.filter(
    (c) =>
      (campaign === "all" || c.campaign === campaign) &&
      (search === "" || `${c.name} ${c.company}`.toLowerCase().includes(search.toLowerCase())),
  );

  const wonCards = filtered.filter((c) => c.stage === "won");
  const lostCards = filtered.filter((c) => c.stage === "lost");
  const winRate = wonCards.length + lostCards.length > 0 ? Math.round((wonCards.length / (wonCards.length + lostCards.length)) * 100) : 0;

  const totalActive = filtered.length;
  const segmentCounts = [...pipelineStages, { key: "won", label: "Won" }, { key: "lost", label: "Lost" }].map((s) => ({
    key: s.key,
    label: s.label,
    count: filtered.filter((c) => c.stage === s.key).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Outreach Pipeline" description="Track where each prospect is in your LinkedIn and email outreach process." />

      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-card p-3">
        <div className="flex items-center gap-2 text-sm">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{totalActive}</span>
          <span className="text-muted-foreground">contacts</span>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Select value={campaign} onValueChange={setCampaign}>
            <SelectTrigger className="h-8 w-[200px]"><SelectValue placeholder="All campaigns" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All campaigns</SelectItem>
              {campaigns.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contacts…" className="h-8 w-56 pl-7" />
          </div>
        </div>
      </div>

      {/* Stage progress summary bar */}
      <div className="space-y-2 rounded-xl border border-border/60 bg-card p-3">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
          {segmentCounts.map((s) =>
            s.count > 0 ? (
              <div key={s.key}
                className={cn("transition-all duration-200", stageColors[s.key]?.segment ?? "bg-muted-foreground/40")}
                style={{ width: `${(s.count / Math.max(1, filtered.length)) * 100}%` }}
                title={`${s.label}: ${s.count}`}
              />
            ) : null,
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          {segmentCounts.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-full", stageColors[s.key]?.segment ?? "bg-muted-foreground/40")} />
              <span>{s.label}</span>
              <span className="font-medium text-foreground">{s.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {pipelineStages.map((s) => {
            const cards = filtered.filter((c) => c.stage === s.key);
            return (
              <Column key={s.key} title={s.label} headerClass={s.color} count={cards.length}>
                {cards.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">No contacts</div>
                ) : cards.map((c) => <Pcard key={c.id} c={c} />)}
              </Column>
            );
          })}
          {/* Won / Lost summary */}
          <div className="w-72 shrink-0 space-y-2">
            <div className="rounded-xl border border-border/60 bg-card p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Outcome</div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-md bg-emerald-500/15 p-3 text-emerald-600 dark:text-emerald-400">
                  <div className="text-2xl font-semibold">{wonCards.length}</div>
                  <div className="text-[11px] uppercase tracking-wide">Won</div>
                </div>
                <div className="rounded-md bg-red-500/15 p-3 text-red-600 dark:text-red-400">
                  <div className="text-2xl font-semibold">{lostCards.length}</div>
                  <div className="text-[11px] uppercase tracking-wide">Lost</div>
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Win rate</span>
                  <span className="font-medium">{winRate}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-emerald-500 transition-all duration-200" style={{ width: `${winRate}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
