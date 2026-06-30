"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { CheckSquare, Plus, AlertTriangle, Clock, CheckCircle2, ChevronDown, Sparkles, ExternalLink } from "lucide-react";
import { tasks } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import { NewTaskModal } from "@/components/app";
import { Link } from "@/i18n/navigation";
import { toast } from "sonner";

const dotColor = { overdue: "bg-red-500", today: "bg-amber-500", upcoming: "bg-muted-foreground/60", done: "bg-emerald-500" } as const;

export default function TasksPage() {
  const [tab, setTab] = useState<"today" | "overdue" | "all" | "done">("today");
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [note, setNote] = useState("");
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
          filtered.map((t) => {
            const isOpen = expanded === t.id;
            return (
              <Card key={t.id} className={cn("border-border/60 transition-all duration-200", t.status === "overdue" && "border-l-4 border-l-red-500", isOpen && "ring-1 ring-primary/30")}>
                <div onClick={() => { setExpanded(isOpen ? null : t.id); setNote(""); }} className="w-full text-left cursor-pointer">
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
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {t.type === "auto" && <Button asChild variant="outline" size="sm"><Link href="/crm/inbox">Reply</Link></Button>}
                      <Button variant="outline" size="sm" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400" onClick={() => toast.success("Task marked as completed")}>Mark Done</Button>
                      <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-200", isOpen && "rotate-180")} />
                    </div>
                  </CardContent>
                </div>
                {isOpen && (
                  <div className="space-y-4 border-t border-border/60 bg-muted/10 p-4 animate-in slide-in-from-top-1 duration-200">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Linked contact</div>
                        <Link href="/crm/contacts/demo" className="inline-flex items-center gap-2 rounded-md border border-border/60 px-2 py-1.5 text-sm transition-all hover:border-primary/40">
                          <Avatar className="h-5 w-5"><AvatarFallback className="bg-gradient-primary text-[9px] text-primary-foreground">{t.initials}</AvatarFallback></Avatar>
                          {t.contact} <ExternalLink className="h-3 w-3 text-muted-foreground" />
                        </Link>
                      </div>
                      <div>
                        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Linked deal</div>
                        <Link href="/crm/deals" className="inline-flex items-center gap-2 rounded-md border border-border/60 px-2 py-1.5 text-sm transition-all hover:border-primary/40">
                          {t.contact.split(" ")[0]} — annual Pro <ExternalLink className="h-3 w-3 text-muted-foreground" />
                        </Link>
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Description</div>
                      <p className="text-sm">{t.title}. {t.type === "auto" ? "This task was auto-created when a positive reply was detected on the campaign — follow up while the lead is warm." : "Manually added by Alex Rivera during pipeline review."}</p>
                      {t.type === "auto" && (
                        <Badge className="mt-2 bg-purple-500/15 text-purple-600 dark:text-purple-400">
                          <Sparkles className="mr-1 h-3 w-3" /> Auto: Reply detected on 'Q1 SaaS founders'
                        </Badge>
                      )}
                    </div>
                    <div>
                      <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Snooze</div>
                      <div className="flex gap-2">
                        {["1 day", "3 days", "1 week"].map((s) => (
                          <Button key={s} variant="outline" size="sm" onClick={() => toast.success(`Snoozed ${s}`)}>{s}</Button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Add note</div>
                      <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add internal note…" />
                      <div className="mt-2 flex justify-end">
                        <Button size="sm" className="bg-gradient-primary text-primary-foreground" onClick={() => { if (note.trim()) { toast.success("Note saved"); setNote(""); } }}>Save</Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
      <NewTaskModal open={open} onOpenChange={setOpen} />
    </div>
  );
}
