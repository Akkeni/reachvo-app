"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Settings, Mail } from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { deals, dealStages } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import { NewDealModal, PipelineStageEditor, DealDrawer } from "@/components/app";
import { toast } from "sonner";

function fmt(n: number) { return `$${(n / 1000).toFixed(0)}k`; }
function fmtFull(n: number) { return `$${n.toLocaleString()}`; }

// Mock channel + days-in-stage + source per deal
const dealMeta: Record<string, { channel: "LinkedIn" | "Email"; days: number; source: string }> = {
  d1: { channel: "LinkedIn", days: 3, source: "Q1 SaaS founders" },
  d2: { channel: "Email", days: 5, source: "Cold outbound — marketing" },
  d3: { channel: "Email", days: 2, source: "Cold outbound — marketing" },
  d4: { channel: "LinkedIn", days: 4, source: "Q1 SaaS founders" },
  d5: { channel: "Email", days: 6, source: "Cold outbound — marketing" },
  d6: { channel: "LinkedIn", days: 8, source: "Q1 SaaS founders" },
  d7: { channel: "LinkedIn", days: 1, source: "Q1 SaaS founders" },
  d8: { channel: "Email", days: 9, source: "Cold outbound — marketing" },
  d9: { channel: "Email", days: 4, source: "Cold outbound — marketing" },
  d10: { channel: "LinkedIn", days: 2, source: "VC partners — intro" },
  d11: { channel: "LinkedIn", days: 5, source: "VC partners — intro" },
  d12: { channel: "LinkedIn", days: 1, source: "VC partners — intro" },
  d13: { channel: "LinkedIn", days: 8, source: "VC partners — intro" },
  d14: { channel: "Email", days: 22, source: "Cold outbound — marketing" },
};

function DealCard({ d, onClick }: { d: (typeof deals)[number]; onClick: () => void }) {
  const meta = dealMeta[d.id] ?? { channel: "Email", days: 4, source: "Q1 SaaS founders" };
  const probColor = d.probability >= 70 ? "bg-emerald-500" : d.probability >= 40 ? "bg-amber-500" : "bg-gradient-primary";
  return (
    <Card
      onClick={onClick}
      className="cursor-pointer border-border/60 transition-all duration-200 hover:border-primary/40 hover:shadow-md"
    >
      <CardContent className="space-y-3 p-3">
        <div className="text-sm font-medium leading-snug">{d.name}</div>
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6"><AvatarFallback className="bg-gradient-primary text-[10px] text-primary-foreground">{d.initials}</AvatarFallback></Avatar>
          <span className="text-xs text-muted-foreground">{d.contact}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <Badge variant="outline" className="font-medium">{fmtFull(d.value)}</Badge>
          <span className="text-muted-foreground">{d.closeDate}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <Badge
            variant="outline"
            className={cn(
              "gap-1",
              meta.channel === "LinkedIn" ? "border-blue-500/40 text-blue-600 dark:text-blue-400" : "border-purple-500/40 text-purple-600 dark:text-purple-400",
            )}
          >
            {meta.channel === "LinkedIn" ? <Linkedin className="h-3 w-3" /> : <Mail className="h-3 w-3" />}
            via {meta.source}
          </Badge>
          <span className="text-muted-foreground">· {meta.days}d in stage</span>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground"><span>Probability</span><span>{d.probability}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full transition-all duration-200", probColor)} style={{ width: `${d.probability}%` }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Col({ label, total, count, accent, children }: { label: string; total: number; count: number; accent?: string; children: React.ReactNode }) {
  return (
    <div className="w-72 shrink-0 space-y-3">
      <div className={cn("flex items-center justify-between rounded-md border border-border/60 bg-card px-3 py-2 text-sm font-semibold", accent)}>
        <span>{label} <span className="ml-1 text-xs font-normal text-muted-foreground">· {fmt(total)}</span></span>
        <Badge variant="outline" className="bg-background text-xs">{count}</Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

const stageSegment: Record<string, string> = {
  prospect: "bg-muted-foreground/40",
  qualified: "bg-blue-500",
  proposal: "bg-indigo-500",
  negotiation: "bg-amber-500",
  won: "bg-emerald-500",
  lost: "bg-red-500",
};

export default function DealsPage() {
  const [dealOpen, setDealOpen] = useState(false);
  const [stagesOpen, setStagesOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState<(typeof deals)[number] | null>(null);
  const [outcomeModal, setOutcomeModal] = useState<{ deal: (typeof deals)[number]; kind: "won" | "lost" } | null>(null);
  const [outcomeReason, setOutcomeReason] = useState("");

  const totals = Object.fromEntries(dealStages.map((s) => [s.key, deals.filter((d) => d.stage === s.key).reduce((a, b) => a + b.value, 0)]));
  const counts = Object.fromEntries(dealStages.map((s) => [s.key, deals.filter((d) => d.stage === s.key).length]));
  const won = deals.filter((d) => d.stage === "won");
  const lost = deals.filter((d) => d.stage === "lost");
  const openDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const totalPipeline = openDeals.reduce((a, b) => a + b.value, 0);

  const enrichedDeal = (d: (typeof deals)[number] | null) => {
    if (!d) return null;
    const m = dealMeta[d.id];
    return { ...d, sourceCampaign: m?.source, daysInStage: m?.days, channel: m?.channel } as any;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deals"
        description={`Total pipeline: ${fmtFull(totalPipeline)} across ${openDeals.length} open deals`}
        actions={<Button className="bg-gradient-primary text-primary-foreground" onClick={() => setDealOpen(true)}><Plus className="mr-1 h-4 w-4" /> New Deal</Button>}
      />

      <div className="flex items-center gap-2">
        <Select defaultValue="main">
          <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="main">Main Pipeline</SelectItem></SelectContent>
        </Select>
        <Button variant="ghost" size="icon" title="Edit stages" onClick={() => setStagesOpen(true)}><Settings className="h-4 w-4" /></Button>
      </div>

      {/* Stage progress bar */}
      <div className="space-y-2 rounded-xl border border-border/60 bg-card p-3">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
          {dealStages.map((s) => {
            const c = counts[s.key];
            return c > 0 ? (
              <div key={s.key}
                className={cn("transition-all duration-200", stageSegment[s.key])}
                style={{ width: `${(c / deals.length) * 100}%` }}
                title={`${s.label}: ${c}`}
              />
            ) : null;
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          {dealStages.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-full", stageSegment[s.key])} />
              <span>{s.label}</span>
              <span className="font-medium text-foreground">{counts[s.key]}</span>
              <span>· {fmt(totals[s.key])}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {dealStages.filter((s) => s.key !== "won" && s.key !== "lost").map((s) => (
            <Col key={s.key} label={s.label} total={totals[s.key]} count={counts[s.key]}>
              {deals.filter((d) => d.stage === s.key).map((d) => (
                <DealCard key={d.id} d={d} onClick={() => setActiveDeal(d)} />
              ))}
            </Col>
          ))}
          <div className="w-[36rem] shrink-0 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div
                className="flex cursor-pointer items-center justify-between rounded-md bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-600 transition-all duration-200 hover:bg-emerald-500/25 dark:text-emerald-400"
                onClick={() => openDeals[0] && setOutcomeModal({ deal: openDeals[0], kind: "won" })}
              >Won ✅ <span className="text-xs">{fmt(totals.won)}</span></div>
              <div
                className="flex cursor-pointer items-center justify-between rounded-md bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-600 transition-all duration-200 hover:bg-red-500/25 dark:text-red-400"
                onClick={() => openDeals[0] && setOutcomeModal({ deal: openDeals[0], kind: "lost" })}
              >Lost ❌ <span className="text-xs">{fmt(totals.lost)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">{won.map((d) => <DealCard key={d.id} d={d} onClick={() => setActiveDeal(d)} />)}</div>
              <div className="space-y-2">{lost.map((d) => <DealCard key={d.id} d={d} onClick={() => setActiveDeal(d)} />)}</div>
            </div>
          </div>
        </div>
      </div>
      <NewDealModal open={dealOpen} onOpenChange={setDealOpen} />
      <PipelineStageEditor open={stagesOpen} onOpenChange={setStagesOpen} />
      <DealDrawer deal={enrichedDeal(activeDeal)} open={!!activeDeal} onOpenChange={(o) => !o && setActiveDeal(null)} />

      {/* Won/Lost confirmation modal */}
      <Dialog open={!!outcomeModal} onOpenChange={(o) => { if (!o) { setOutcomeModal(null); setOutcomeReason(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{outcomeModal?.kind === "won" ? "Mark as Won ✅" : "Mark as Lost ❌"}</DialogTitle>
            <DialogDescription>{outcomeModal?.deal.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Reason <span className="text-destructive">*</span></Label>
              <Select value={outcomeReason} onValueChange={setOutcomeReason}>
                <SelectTrigger><SelectValue placeholder="Select a reason" /></SelectTrigger>
                <SelectContent>
                  {(outcomeModal?.kind === "won"
                    ? ["Closed deal", "Verbal agreement", "Signed contract"]
                    : ["No budget", "No response", "Chose competitor", "Timing"]
                  ).map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notes <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Textarea rows={3} placeholder="Add context…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOutcomeModal(null); setOutcomeReason(""); }}>Cancel</Button>
            <Button
              disabled={!outcomeReason}
              className={cn(outcomeModal?.kind === "won" ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-red-500 text-white hover:bg-red-600")}
              onClick={() => { toast.success(`Deal marked as ${outcomeModal?.kind}`); setOutcomeModal(null); setOutcomeReason(""); }}
            >Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
