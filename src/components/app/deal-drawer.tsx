"use client";

import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Linkedin } from "@/components/icons/linkedin";
import { ExternalLink, Plus, Check, CircleDot, Pencil } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Deal = {
  id: string;
  name: string;
  contact: string;
  initials: string;
  value: number;
  closeDate: string;
  probability: number;
  stage: string;
  sourceCampaign?: string;
  daysInStage?: number;
  channel?: "LinkedIn" | "Email";
};

const stageHistory = [
  { from: "Qualified", to: "Proposal Sent", who: "Alex Rivera", when: "2d ago" },
  { from: "Prospect", to: "Qualified", who: "Alex Rivera", when: "8d ago" },
  { from: "—", to: "Prospect", who: "Auto-created", when: "12d ago" },
];

const linkedTasks = [
  { id: "lt1", title: "Send pricing deck", due: "Today · 4pm", done: false },
  { id: "lt2", title: "Follow up on proposal", due: "Tomorrow", done: false },
  { id: "lt3", title: "Intro call recap email", due: "Sent 3d ago", done: true },
];

const initialNotes = [
  { id: "n1", who: "Alex Rivera", initials: "AR", when: "2d ago", text: "Sarah confirmed she's the budget owner. Wants pricing for 50 seats annual." },
  { id: "n2", who: "Jordan Kim", initials: "JK", when: "5d ago", text: "Looped in their RevOps team — they'll review next week." },
];

export function DealDrawer({ deal, open, onOpenChange }: { deal: Deal | null; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(deal?.name ?? "");
  const [value, setValue] = useState(deal?.value ?? 0);
  const [prob, setProb] = useState(deal?.probability ?? 0);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState(initialNotes);

  if (!deal) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[480px]">
        <SheetHeader className="space-y-3 border-b border-border/60 p-5">
          <div className="flex items-start justify-between gap-3">
            {editing ? (
              <Input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
                className="text-base font-semibold"
              />
            ) : (
              <SheetTitle onClick={() => setEditing(true)} className="cursor-text text-base">
                {name || deal.name} <Pencil className="ml-1 inline h-3 w-3 text-muted-foreground" />
              </SheetTitle>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="capitalize">{deal.stage}</Badge>
            <Button size="sm" className="bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 dark:text-emerald-400" onClick={() => { toast.success("Marked as Won"); onOpenChange(false); }}>
              <Check className="mr-1 h-3 w-3" /> Mark Won
            </Button>
            <Button size="sm" variant="outline" className="border-red-500/40 text-red-600 dark:text-red-400" onClick={() => { toast.success("Marked as Lost"); onOpenChange(false); }}>
              Mark Lost
            </Button>
          </div>
        </SheetHeader>

        <div className="space-y-6 p-5">
          {/* Contact */}
          <section>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contact</div>
            <div className="flex items-center gap-3 rounded-lg border border-border/60 p-3">
              <Avatar className="h-9 w-9"><AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{deal.initials}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{deal.contact}</div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Linkedin className="h-3 w-3 text-blue-500" /> linkedin.com/in/{deal.contact.toLowerCase().replace(/\s+/g, "")}
                </div>
              </div>
              <Button variant="ghost" size="sm" className="text-xs"><ExternalLink className="mr-1 h-3 w-3" />View</Button>
            </div>
          </section>

          {/* Deal details */}
          <section>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Deal details</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Value">
                <div className="relative">
                  <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                  <Input className="h-8 pl-5 text-sm" type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} />
                </div>
              </Field>
              <Field label="Close Date">
                <Input className="h-8 text-sm" defaultValue={deal.closeDate} />
              </Field>
              <Field label="Probability">
                <div className="space-y-1">
                  <Input className="h-8 text-sm" type="number" min={0} max={100} value={prob} onChange={(e) => setProb(Number(e.target.value))} />
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full transition-all duration-200", prob >= 70 ? "bg-emerald-500" : prob >= 40 ? "bg-amber-500" : "bg-gradient-primary")} style={{ width: `${prob}%` }} />
                  </div>
                </div>
              </Field>
              <Field label="Source Campaign">
                <Badge variant="outline" className="font-normal">{deal.sourceCampaign ?? "Q1 SaaS founders"}</Badge>
              </Field>
              <Field label="Pipeline"><div className="text-sm">Main Pipeline</div></Field>
              <Field label="Days in stage"><div className="text-sm">{deal.daysInStage ?? 4}d</div></Field>
            </div>
          </section>

          {/* Stage history */}
          <section>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Stage history</div>
            <ol className="relative space-y-3 border-l border-border/60 pl-4">
              {stageHistory.map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[19px] top-1 grid h-2.5 w-2.5 place-items-center rounded-full bg-gradient-primary ring-4 ring-background" />
                  <div className="text-sm"><span className="text-muted-foreground">{h.from}</span> → <span className="font-medium">{h.to}</span></div>
                  <div className="text-xs text-muted-foreground">{h.who} · {h.when}</div>
                </li>
              ))}
            </ol>
          </section>

          {/* Linked tasks */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Linked tasks</div>
              <Button size="sm" variant="ghost" className="h-7 text-xs"><Plus className="mr-1 h-3 w-3" />Add Task</Button>
            </div>
            <div className="space-y-2">
              {linkedTasks.map((t) => (
                <div key={t.id} className="flex items-center gap-3 rounded-lg border border-border/60 p-3 transition-all duration-200 hover:border-primary/40">
                  <CircleDot className={cn("h-3.5 w-3.5", t.done ? "text-emerald-500" : "text-amber-500")} />
                  <div className="min-w-0 flex-1">
                    <div className={cn("truncate text-sm", t.done && "text-muted-foreground line-through")}>{t.title}</div>
                    <div className="text-xs text-muted-foreground">{t.due}</div>
                  </div>
                  {!t.done && <Button size="sm" variant="outline" className="h-7 text-xs">Mark Done</Button>}
                </div>
              ))}
            </div>
          </section>

          {/* Notes */}
          <section>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notes</div>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note…" />
            <div className="mt-2 flex justify-end">
              <Button size="sm" className="bg-gradient-primary text-primary-foreground" onClick={() => {
                if (!note.trim()) return;
                setNotes([{ id: `n${Date.now()}`, who: "Alex Rivera", initials: "AR", when: "Just now", text: note }, ...notes]);
                setNote("");
              }}>Add Note</Button>
            </div>
            <div className="mt-3 space-y-2">
              {notes.map((n) => (
                <div key={n.id} className="rounded-lg border border-border/60 p-3">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6"><AvatarFallback className="bg-gradient-primary text-[10px] text-primary-foreground">{n.initials}</AvatarFallback></Avatar>
                    <span className="text-xs font-medium">{n.who}</span>
                    <span className="text-xs text-muted-foreground">· {n.when}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{n.text}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}
