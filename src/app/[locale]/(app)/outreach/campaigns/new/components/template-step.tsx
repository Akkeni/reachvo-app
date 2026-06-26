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
  Eye,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CAMPAIGN_TEMPLATES } from "@/lib/templates-data";
import { TemplatePreviewModal } from "./template-preview-modal";
import { SeqStep, getVisualDetails } from "./sequence-step/node-types";

export function TemplateStep({ templateId, onPick }: { templateId: string | null; onPick: (id: string) => void }) {
  const [tab, setTab] = useState<"pre" | "saved" | "custom">("pre");
  const [filter, setFilter] = useState<"all" | "generate" | "recruit" | "connect" | "engage">("all");
  
  // State for preview modal
  const [previewTemplate, setPreviewTemplate] = useState<{ name: string; steps: SeqStep[] } | null>(null);

  // Filter templates
  const filteredTemplates = CAMPAIGN_TEMPLATES.filter((t) => {
    if (filter === "all") return true;
    return t.category === filter;
  });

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
              className={cn("rounded-md px-3 py-1.5 transition-colors cursor-pointer", tab === t ? "bg-background shadow-sm font-medium text-foreground" : "text-muted-foreground")}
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
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  filter === f.id ? "border-primary/60 bg-primary/10 text-primary" : "border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50"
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
                "group flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/70 bg-muted/10 p-6 text-center transition-colors hover:border-primary/60 hover:bg-primary/5 cursor-pointer",
                templateId === "custom" && "border-primary/60 bg-primary/5"
              )}
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-primary text-primary-foreground">
                <Plus className="h-5 w-5" />
              </span>
              <div className="text-sm font-semibold">Custom campaign</div>
              <div className="text-xs text-muted-foreground">Build your own from scratch</div>
            </button>

            {filteredTemplates.map((t) => {
              const active = templateId === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => onPick(t.id)}
                  className={cn(
                    "group relative flex flex-col rounded-xl border border-border/60 bg-card p-4 text-left transition-colors hover:border-primary/40 cursor-pointer select-none",
                    active && "border-primary/70 ring-1 ring-primary/40"
                  )}
                >
                  <div className="mb-3 flex gap-1.5 flex-wrap">
                    {t.channels.map((c) => (
                      <Badge
                        key={c}
                        variant="outline"
                        className={cn(
                          "text-[10px] pointer-events-none",
                          c === "LinkedIn" ? "border-sky-500/40 text-sky-500" : "border-orange-500/40 text-orange-500"
                        )}
                      >
                        {c}
                      </Badge>
                    ))}
                  </div>

                  {/* Flow Chart Preview Window with Hover Action */}
                  <div className="relative group/preview w-full">
                    <MiniSequencePreview steps={t.steps} />
                    
                    {/* Hover Button Overlay */}
                    <div className="absolute inset-0 bg-background/40 dark:bg-background/60 backdrop-blur-[1px] opacity-0 group-hover/preview:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewTemplate({ name: t.name, steps: t.steps });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground font-semibold text-xs rounded-lg shadow-elegant hover:scale-105 transition-transform duration-100 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview template
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 text-sm font-semibold text-foreground line-clamp-1">{t.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground line-clamp-2 leading-relaxed">{t.desc}</div>
                </div>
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
          className="grid w-full place-items-center rounded-xl border-2 border-dashed border-border/70 bg-muted/10 py-16 text-center transition-colors hover:border-primary/60 cursor-pointer"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-primary text-primary-foreground">
            <Plus className="h-6 w-6" />
          </span>
          <div className="mt-3 text-sm font-semibold">Start a custom campaign</div>
          <div className="text-xs text-muted-foreground">A blank canvas to design your own sequence</div>
        </button>
      )}

      {/* Full zoomable/pannable flowchart preview modal */}
      <TemplatePreviewModal
        isOpen={previewTemplate !== null}
        onClose={() => setPreviewTemplate(null)}
        templateName={previewTemplate?.name || ""}
        steps={previewTemplate?.steps || []}
      />
    </div>
  );
}

function getTopSteps(steps: SeqStep[], max: number = 3): SeqStep[] {
  const result: SeqStep[] = [];
  let current = steps.find((s) => s.parent_step_id === null);

  while (current && result.length < max) {
    result.push(current);
    if (current.kind === "condition") {
      let next = steps.find((s) => s.parent_step_id === current!.id && s.branch === "yes");
      if (!next) {
        next = steps.find((s) => s.parent_step_id === current!.id && s.branch === "main");
      }
      current = next;
    } else {
      current = steps.find((s) => s.parent_step_id === current!.id && s.branch === "main");
    }
  }

  return result;
}

function MiniSequencePreview({ steps }: { steps: SeqStep[] }) {
  const displaySteps = getTopSteps(steps, 3);

  return (
    <div className="flex h-36 flex-col justify-between rounded-lg bg-muted/15 border border-border/40 p-3 w-full overflow-hidden select-none">
      <div className="flex flex-col gap-0.5 w-full">
        {displaySteps.map((step, idx) => {
          const checkKind = step.kind === "condition" && step.conditionType ? step.conditionType : step.kind;
          const meta = getVisualDetails(checkKind as any);
          const Icon = meta.icon;

          return (
            <div key={step.id} className="w-full flex flex-col">
              <div className="flex items-center gap-2 w-full text-left">
                <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px]", meta.bg)}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="text-[11px] font-semibold text-foreground truncate flex-1">
                  {step.label || meta.label}
                </span>
              </div>
              {idx < displaySteps.length - 1 && (
                <div className="flex w-6 justify-center my-0.5">
                  <div className="w-px h-2 bg-border/60" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {steps.length > 3 && (
        <div className="text-[9px] text-muted-foreground font-semibold bg-muted/40 px-2 py-0.5 rounded border border-border/40 w-fit mt-1">
          + {steps.length - 3} more steps
        </div>
      )}
    </div>
  );
}
