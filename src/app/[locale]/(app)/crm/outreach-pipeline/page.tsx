"use client";

import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { GripVertical } from "lucide-react";
import { pipelineCards, pipelineStages } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";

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
  return (
    <Card className="group border-border/60 transition-shadow hover:shadow-md">
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <Avatar className="h-8 w-8"><AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{c.initials}</AvatarFallback></Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{c.name}</div>
            <div className="truncate text-xs text-muted-foreground">{c.company}</div>
          </div>
          <GripVertical className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <Badge variant="outline" className="font-normal">{c.campaign}</Badge>
          <span className="text-muted-foreground">{c.days}d</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function OutreachPipelinePage() {
  const wonCards = pipelineCards.filter((c) => c.stage === "won");
  const lostCards = pipelineCards.filter((c) => c.stage === "lost");
  return (
    <div className="space-y-6">
      <PageHeader title="Outreach Pipeline" description="Visual Kanban of every prospect across your outreach journey." />
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {pipelineStages.map((s) => {
            const cards = pipelineCards.filter((c) => c.stage === s.key);
            return (
              <Column key={s.key} title={s.label} headerClass={s.color} count={cards.length}>
                {cards.map((c) => <Pcard key={c.id} c={c} />)}
              </Column>
            );
          })}
          <div className="w-72 shrink-0 space-y-3">
            <div className="flex gap-2">
              <div className="flex flex-1 items-center justify-between rounded-md bg-emerald-500/15 px-3 py-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                Won <Badge variant="outline" className="bg-background">{wonCards.length}</Badge>
              </div>
              <div className="flex flex-1 items-center justify-between rounded-md bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-400">
                Lost <Badge variant="outline" className="bg-background">{lostCards.length}</Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">{wonCards.map((c) => <Pcard key={c.id} c={c} />)}</div>
              <div className="space-y-2">{lostCards.map((c) => <Pcard key={c.id} c={c} />)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
