"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Settings } from "lucide-react";
import { deals, dealStages } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import { NewDealModal, PipelineStageEditor } from "@/components/app";

function fmt(n: number) { return `$${(n / 1000).toFixed(0)}k`; }

function DealCard({ d }: { d: (typeof deals)[number] }) {
  return (
    <Card className="border-border/60 transition-shadow hover:shadow-md">
      <CardContent className="space-y-3 p-3">
        <div className="text-sm font-medium leading-snug">{d.name}</div>
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6"><AvatarFallback className="bg-gradient-primary text-[10px] text-primary-foreground">{d.initials}</AvatarFallback></Avatar>
          <span className="text-xs text-muted-foreground">{d.contact}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <Badge variant="outline" className="font-medium">${d.value.toLocaleString()}</Badge>
          <span className="text-muted-foreground">{d.closeDate}</span>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground"><span>Probability</span><span>{d.probability}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-gradient-primary" style={{ width: `${d.probability}%` }} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Col({ label, total, accent, children }: { label: string; total: number; accent?: string; children: React.ReactNode }) {
  return (
    <div className="w-72 shrink-0 space-y-3">
      <div className={cn("flex items-center justify-between rounded-md border border-border/60 bg-card px-3 py-2 text-sm font-semibold", accent)}>
        <span>{label}</span>
        <span className="text-xs text-muted-foreground">{fmt(total)}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

export default function DealsPage() {
  const [dealOpen, setDealOpen] = useState(false);
  const [stagesOpen, setStagesOpen] = useState(false);
  const totals = Object.fromEntries(dealStages.map((s) => [s.key, deals.filter((d) => d.stage === s.key).reduce((a, b) => a + b.value, 0)]));
  const won = deals.filter((d) => d.stage === "won");
  const lost = deals.filter((d) => d.stage === "lost");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deals"
        description="Track your opportunities"
        actions={<Button className="bg-gradient-primary text-primary-foreground" onClick={() => setDealOpen(true)}><Plus className="mr-1 h-4 w-4" /> New Deal</Button>}
      />
      <div className="flex items-center gap-2">
        <Select defaultValue="main">
          <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="main">Main Pipeline</SelectItem></SelectContent>
        </Select>
        <Button variant="ghost" size="icon" title="Edit stages" onClick={() => setStagesOpen(true)}><Settings className="h-4 w-4" /></Button>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {dealStages.filter((s) => s.key !== "won" && s.key !== "lost").map((s) => (
            <Col key={s.key} label={s.label} total={totals[s.key]}>
              {deals.filter((d) => d.stage === s.key).map((d) => <DealCard key={d.id} d={d} />)}
            </Col>
          ))}
          <div className="w-[36rem] shrink-0 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded-md bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">Won ✅ <span className="text-xs">{fmt(totals.won)}</span></div>
              <div className="flex items-center justify-between rounded-md bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-400">Lost ❌ <span className="text-xs">{fmt(totals.lost)}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">{won.map((d) => <DealCard key={d.id} d={d} />)}</div>
              <div className="space-y-2">{lost.map((d) => <DealCard key={d.id} d={d} />)}</div>
            </div>
          </div>
        </div>
      </div>
      <NewDealModal open={dealOpen} onOpenChange={setDealOpen} />
      <PipelineStageEditor open={stagesOpen} onOpenChange={setStagesOpen} />
    </div>
  );
}
