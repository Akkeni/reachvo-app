"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CheckSquare, Plus, AlertTriangle, Clock, CheckCircle2 } from "lucide-react";
import { tasks } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import { NewTaskModal } from "@/components/app";
import Link from "next/link";

const dotColor = { overdue: "bg-red-500", today: "bg-amber-500", upcoming: "bg-muted-foreground/60", done: "bg-emerald-500" } as const;

export default function TasksPage() {
  const [tab, setTab] = useState<"today" | "overdue" | "all" | "done">("today");
  const [open, setOpen] = useState(false);
  const counts = {
    today: tasks.filter((t) => t.status === "today").length,
    overdue: tasks.filter((t) => t.status === "overdue").length,
    all: tasks.length,
    done: 0,
  };
  const filtered = tab === "all" ? tasks : tab === "done" ? [] : tasks.filter((t) => t.status === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Follow-ups and pending actions"
        actions={<Button className="bg-gradient-primary text-primary-foreground" onClick={() => setOpen(true)}><Plus className="mr-1 h-4 w-4" /> New Task</Button>}
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open Tasks" value="24" icon={CheckSquare} />
        <StatCard label="Overdue" value="7" icon={AlertTriangle} delta={-12} />
        <StatCard label="Due Today" value="3" icon={Clock} />
        <StatCard label="Completed this week" value="18" icon={CheckCircle2} delta={22} />
      </div>

      <div className="flex items-center gap-1 border-b border-border/60">
        {([
          ["today", `Today (${counts.today})`],
          ["overdue", `Overdue (${counts.overdue})`],
          ["all", `All (24)`],
          ["done", `Done`],
        ] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k as typeof tab)} className={cn("border-b-2 px-3 py-2 text-sm", tab === k ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{l}</button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border/60 p-12 text-center text-sm text-muted-foreground">No tasks to show.</div>
        ) : (
          filtered.map((t) => (
            <Card key={t.id} className={cn("border-border/60", t.status === "overdue" && "border-l-4 border-l-red-500")}>
              <CardContent className="flex items-center gap-3 p-4">
                <span className={cn("h-2.5 w-2.5 rounded-full", dotColor[t.status])} />
                <Avatar className="h-8 w-8"><AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{t.initials}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{t.contact}</span>
                    <Badge variant="outline" className={cn(t.type === "auto" ? "border-purple-500/40 text-purple-600 dark:text-purple-400" : "")}>
                      {t.type === "auto" ? "Auto" : "Manual"}
                    </Badge>
                  </div>
                  <div className="truncate text-sm text-muted-foreground">{t.title}</div>
                </div>
                <div className="hidden sm:block text-xs text-muted-foreground">{t.due}</div>
                <div className="flex items-center gap-1">
                  {t.type === "auto" && <Button asChild variant="outline" size="sm"><Link href="/crm/inbox">Reply</Link></Button>}
                  <Button variant="outline" size="sm" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400">Mark Done</Button>
                  <Button variant="ghost" size="sm">Snooze</Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
      <NewTaskModal open={open} onOpenChange={setOpen} />
    </div>
  );
}
