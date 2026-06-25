"use client";

import { useState } from "react";
import {
  Layers,
  Users,
  Contact,
  UserPlus,
  Network,
  Plus,
  Star,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TEMPLATES = [
  { id: "lite", name: "Lite prospecting", channels: ["LinkedIn"], desc: "Light-touch invite + 1 follow-up" },
  { id: "balanced", name: "Balanced outreach", channels: ["LinkedIn", "Email"], desc: "Connect, message, email follow-up" },
  { id: "intensive", name: "Intensive targeting", channels: ["LinkedIn", "Email"], desc: "Multi-touch across 14 days" },
  { id: "csuite", name: "C-Suite path", channels: ["LinkedIn"], desc: "Executive-grade slow sequence" },
  { id: "recruit", name: "Recruit talents", channels: ["LinkedIn"], desc: "Sourcing & follow-up cadence" },
  { id: "engage", name: "Engage with network", channels: ["LinkedIn"], desc: "Re-warm dormant connections" },
  { id: "founder", name: "Founder intro", channels: ["LinkedIn", "Email"], desc: "Short, founder-to-founder" },
  { id: "event", name: "Event follow-up", channels: ["Email"], desc: "Post-event nurture sequence" },
];

export function TemplateStep({ templateId, onPick }: { templateId: string | null; onPick: (id: string) => void }) {
  const [tab, setTab] = useState<"pre" | "saved" | "custom">("pre");
  const [filter, setFilter] = useState<"all" | "generate" | "recruit" | "connect" | "engage">("all");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Sequence templates</h2>
          <p className="text-sm text-muted-foreground">Start from a proven sequence or build from scratch.</p>
        </div>
        <div className="inline-flex rounded-lg border border-border/60 bg-muted/30 p-1 text-sm">
          {(["pre", "saved", "custom"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn("rounded-md px-3 py-1.5 transition-colors", tab === t ? "bg-background shadow-sm font-medium" : "text-muted-foreground")}
            >
              {t === "pre" ? "Pre-built" : t === "saved" ? "Saved" : "Custom"}
            </button>
          ))}
        </div>
      </div>

      {tab === "pre" && (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All", icon: Layers },
              { id: "generate", label: "Generate leads", icon: Users },
              { id: "recruit", label: "Recruit talents", icon: Contact },
              { id: "connect", label: "Build connections", icon: UserPlus },
              { id: "engage", label: "Engage network", icon: Network },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id as typeof filter)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  filter === f.id ? "border-primary/60 bg-primary/10 text-primary" : "border-border/60 text-muted-foreground hover:text-foreground"
                )}
              >
                <f.icon className="h-3.5 w-3.5" />
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => onPick("custom")}
              className={cn(
                "group flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/70 bg-muted/10 p-6 text-center transition-colors hover:border-primary/60 hover:bg-primary/5",
                templateId === "custom" && "border-primary/60 bg-primary/5"
              )}
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-primary text-primary-foreground">
                <Plus className="h-5 w-5" />
              </span>
              <div className="text-sm font-semibold">Custom campaign</div>
              <div className="text-xs text-muted-foreground">Build your own from scratch</div>
            </button>

            {TEMPLATES.map((t) => {
              const active = templateId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onPick(t.id)}
                  className={cn(
                    "group flex flex-col rounded-xl border border-border/60 bg-card p-4 text-left transition-colors hover:border-primary/40",
                    active && "border-primary/70 ring-1 ring-primary/40"
                  )}
                >
                  <div className="mb-3 flex gap-1.5">
                    {t.channels.map((c) => (
                      <Badge
                        key={c}
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          c === "LinkedIn" ? "border-sky-500/40 text-sky-500" : "border-orange-500/40 text-orange-500"
                        )}
                      >
                        {c}
                      </Badge>
                    ))}
                  </div>
                  <MiniSequencePreview />
                  <div className="mt-3 text-sm font-semibold">{t.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{t.desc}</div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "saved" && (
        <div className="grid place-items-center rounded-xl border border-dashed border-border/70 py-16 text-center">
          <Star className="h-8 w-8 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold">No saved templates yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">Save a sequence you build to reuse it later.</p>
        </div>
      )}

      {tab === "custom" && (
        <button
          onClick={() => onPick("custom")}
          className="grid w-full place-items-center rounded-xl border-2 border-dashed border-border/70 bg-muted/10 py-16 text-center transition-colors hover:border-primary/60"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-primary text-primary-foreground">
            <Plus className="h-6 w-6" />
          </span>
          <div className="mt-3 text-sm font-semibold">Start a custom campaign</div>
          <div className="text-xs text-muted-foreground">A blank canvas to design your own sequence</div>
        </button>
      )}
    </div>
  );
}

function MiniSequencePreview() {
  return (
    <div className="flex h-24 flex-col items-center justify-center gap-1 rounded-lg bg-muted/40 p-2 w-full">
      {["bg-primary/70", "bg-primary/50", "bg-primary/30"].map((b, i) => (
        <div key={i} className="flex items-center gap-1">
          <span className={cn("h-1.5 w-12 rounded-full", b)} />
          {i < 2 && <span className="h-3 w-px bg-border" />}
        </div>
      ))}
    </div>
  );
}
