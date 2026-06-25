"use client";

import { useState, useEffect } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Move,
  MousePointer,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  StepKind,
  SeqStep,
  getVisualDetails,
  RECIPIENT_FIELDS,
  CONDITION_OPERATORS,
} from "./node-types";
import { RenderSequenceFlow } from "./canvas-flow";

import {
  findStep,
  removeStep,
  updateStep,
  copyStep,
  isDescendant,
  insertStepAt,
  flattenStepTree,
} from "./helpers";

import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";


function generateStepId() {
  return `s_${Date.now()}`;
}

export function SequenceStep({
  sequence,
  setSequence,
  stepTypes: initialStepTypes = [],
}: {
  sequence: SeqStep[];
  setSequence: (v: SeqStep[]) => void;
  stepTypes?: any[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeSelectorTab, setActiveSelectorTab] = useState<"steps" | "conditions">("steps");

  // Zoom, Pan, Maximize state
  const [zoom, setZoom] = useState<number>(1.0);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isPanningMode, setIsPanningMode] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Step selector dialog state
  const [isAddStepOpen, setIsAddStepOpen] = useState<boolean>(false);
  const [branchConfig, setBranchConfig] = useState<{
    parentId: string | null;
    branch: "main" | "yes" | "no";
  } | null>(null);
  const [insertBeforeId, setInsertBeforeId] = useState<string | null>(null);

  // ── Self-fetch step types (like Skoop's fetchCampaignStepTypes in CampaignContext) ──
  // The user is always authenticated when on this page; session cookies are sent automatically.
  // We accept initialStepTypes from the parent as a fast-path, but also fetch ourselves
  // so the dialog always has data regardless of parent timing.
  const [stepTypes, setStepTypes] = useState<any[]>(initialStepTypes);
  const [stepTypesLoading, setStepTypesLoading] = useState(initialStepTypes.length === 0);

  useEffect(() => {
    if (initialStepTypes.length > 0) {
      const timer = setTimeout(() => {
        setStepTypes(initialStepTypes);
        setStepTypesLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }
    // Fetch from API — session cookie is automatically included by the browser
    async function fetchStepTypes() {
      try {
        const res = await fetch("/api/campaigns/steps/types");
        const json = await res.json();
        if (res.ok && json.success) {
          setStepTypes(json.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch campaign step types:", err);
      } finally {
        setStepTypesLoading(false);
      }
    }
    fetchStepTypes();
  }, [initialStepTypes]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // ── Group step types by category (mirrors Skoop StepSelector.js lines 97-126) ──
  const automaticSteps = stepTypes.filter((s) => s.category === "Automatic Steps" && s.typeName !== "wait" && s.typeName !== "delay");
  const emailMsgSteps = automaticSteps
    .filter((s) => ["email", "whatsapp", "sms"].includes(s.typeName))
    .sort((a, b) => ["email", "whatsapp", "sms"].indexOf(a.typeName) - ["email", "whatsapp", "sms"].indexOf(b.typeName));
  const linkedInOrder = [
    "linkedin_message", "linkedin_invitation", "linkedin_follow",
    "linkedin_profile_visit", "linkedin_post_reaction", "linkedin_post_comment",
    "linkedin_endorse_skills", "linkedin_withdraw_invitation",
    "linkedin_inmail", "linkedin_sales_nav_message",
  ];
  const linkedInSteps = automaticSteps
    .filter((s) => s.typeName.startsWith("linkedin_"))
    .sort((a, b) => linkedInOrder.indexOf(a.typeName) - linkedInOrder.indexOf(b.typeName));
  const manualSteps = stepTypes.filter((s) => s.category === "Manual execution");
  const conditionSteps = stepTypes.filter((s) => s.category === "Conditions");

  const recipientInfoConditions = conditionSteps.filter((s) =>
    ["has_email", "has_linkedin_url", "is_first_degree", "custom_condition"].includes(s.typeName)
  );
  const recipientActionConditions = conditionSteps.filter((s) =>
    [
      "opened_email",
      "clicked_link",
      "unsubscribed",
      "linkedin_accepted",
      "linkedin_message_opened",
      "linkedin_message_replied",
    ].includes(s.typeName)
  );
  const callSmsConditions = conditionSteps.filter((s) =>
    ["has_phone", "call_status"].includes(s.typeName)
  );

  const selectedStep = findStep(sequence, selectedId);


  // Zoom in
  function handleZoomIn() {
    setZoom((z) => Math.min(1.5, z + 0.1));
  }

  // Zoom out
  function handleZoomOut() {
    setZoom((z) => Math.max(0.5, z - 0.1));
  }

  // Reset zoom & pan
  function handleFit() {
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
  }

  // Mouse pan handlers
  function handleMouseDown(e: React.MouseEvent) {
    if (!isPanningMode) return;
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest(".sortable-step-node") ||
      target.closest("[role='dialog']")
    ) {
      return;
    }
    setIsPanning(true);
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!isPanning) return;
    setPanX(e.clientX - dragStart.x);
    setPanY(e.clientY - dragStart.y);
  }

  function handleMouseUp() {
    setIsPanning(false);
  }

  // Handle wheel scrolling to pan the canvas (and zoom if Ctrl is held)
  function handleWheel(e: React.WheelEvent) {
    if (e.ctrlKey) {
      e.preventDefault();
      const zoomFactor = 0.05;
      if (e.deltaY < 0) {
        setZoom((z) => Math.min(1.5, z + zoomFactor));
      } else {
        setZoom((z) => Math.max(0.5, z - zoomFactor));
      }
    } else {
      setPanX((x) => x - e.deltaX);
      setPanY((y) => y - e.deltaY);
    }
  }

  // Trigger modal when user clicks '+' insertion point
  function openAddStepModal(
    parentId: string | null,
    branch: "main" | "yes" | "no",
    insertBeforeId: string | null = null
  ) {
    setBranchConfig({ parentId, branch });
    setInsertBeforeId(insertBeforeId);
    setIsAddStepOpen(true);
  }

  // Insert step from Selector modal
  function selectNewStepKind(
    kind: StepKind,
    stepTypeId: string,
    displayName: string,
    category: string
  ) {
    if (!branchConfig) return;
    const isConditionCategory = category === "Conditions";
    const newStep: SeqStep = {
      id: generateStepId(),
      kind: isConditionCategory ? "condition" : kind,
      label: displayName,
      branch: branchConfig.branch,
      parent_step_id: branchConfig.parentId,
      ...(kind === "delay" ? { delayDays: 2 } : {}),
      ...(isConditionCategory ? { conditionType: kind } : {}),
    };

    const nextSequence = insertStepAt(
      sequence,
      newStep,
      branchConfig.parentId,
      branchConfig.branch,
      insertBeforeId
    );
    setSequence(nextSequence);
    setIsAddStepOpen(false);
    setBranchConfig(null);
    setInsertBeforeId(null);
  }

  // Copy step
  function handleCopyStep(id: string) {
    setSequence(copyStep(sequence, id));
  }

  // Delete step
  function handleDeleteStep(id: string) {
    setSequence(removeStep(sequence, id));
    if (selectedId === id) setSelectedId(null);
  }

  // Update step configuration fields
  function handleUpdateStep(id: string, patch: Partial<SeqStep>) {
    setSequence(updateStep(sequence, id, patch));
  }

  // Drag and drop sorting handle
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeStep = sequence.find((s) => s.id === activeId);
    const overStep = sequence.find((s) => s.id === overId);
    if (!activeStep || !overStep) return;

    // Prevent cycles: dragging parent step onto one of its descendant steps,
    // EXCEPT when they are adjacent (immediate parent/child relation) which is a simple swap.
    if (isDescendant(sequence, overId, activeId) && overStep.parent_step_id !== activeId) {
      return;
    }

    // Role-swap parent connections with safety checks to prevent self-reference loops
    const updated = sequence.map((s) => {
      if (s.id === activeId) {
        let newParentId = overStep.parent_step_id;
        const newBranch = overStep.branch;

        if (newParentId === activeId) {
          newParentId = overId;
        }

        return {
          ...s,
          parent_step_id: newParentId,
          branch: newBranch,
        };
      }
      if (s.id === overId) {
        let newParentId = activeStep.parent_step_id;
        const newBranch = activeStep.branch;

        if (newParentId === overId) {
          newParentId = activeId;
        }

        return {
          ...s,
          parent_step_id: newParentId,
          branch: newBranch,
        };
      }
      return s;
    });

    const oldIndex = updated.findIndex((s) => s.id === activeId);
    const newIndex = updated.findIndex((s) => s.id === overId);

    if (oldIndex !== -1 && newIndex !== -1) {
      setSequence(arrayMove(updated, oldIndex, newIndex));
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Sequence builder</h2>
        <p className="text-sm text-muted-foreground">
          Compose your outreach flow with steps, waits, and conditions. Click any node to edit.
        </p>
      </div>

      <div
        className={cn(
          "grid gap-5 transition-all duration-300",
          isExpanded
            ? "fixed inset-0 z-50 bg-background p-6 grid-cols-1 lg:grid-cols-[1fr_420px]"
            : "grid-cols-1 lg:grid-cols-[1fr_420px]"
        )}
      >
        {/* Canvas Area */}
        <div
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className={cn(
            "relative overflow-hidden rounded-xl border border-border/60 bg-muted/10 p-6 min-h-[500px] flex items-start justify-center",
            isPanningMode ? "cursor-grab active:cursor-grabbing" : "",
            isExpanded ? "h-full" : "h-[600px]"
          )}
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div
            className="transition-transform duration-75 origin-top flex flex-col items-center select-none"
            style={{
              transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            }}
          >
            <div className="mb-0 rounded-full bg-emerald-500 px-5 py-1.5 text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 select-none">
              Start
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
              modifiers={[restrictToVerticalAxis]}
            >
              <SortableContext
                items={flattenStepTree(sequence).map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <RenderSequenceFlow
                  steps={sequence}
                  parentId={null}
                  branch="main"
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onRemove={handleDeleteStep}
                  onAddStep={openAddStepModal}
                  onCopy={handleCopyStep}
                />
              </SortableContext>
            </DndContext>

            <div className="mx-auto inline-flex items-center gap-2 rounded-md border border-dashed border-border/70 px-3 py-2 text-xs text-muted-foreground my-1 bg-card select-none">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
              End of sequence
            </div>
          </div>

          {/* Canvas Floating Toolbar */}
          <div className="pointer-events-auto absolute top-4 right-4 flex flex-row rounded-md border border-border/60 bg-background shadow-md hover:shadow-lg transition-shadow duration-300 z-20 animate-float">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none rounded-l-md"
              onClick={handleZoomIn}
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none"
              onClick={handleZoomOut}
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-8 w-8 rounded-none",
                isPanningMode && "bg-primary/10 text-primary"
              )}
              onClick={() => setIsPanningMode(!isPanningMode)}
              title="Toggle Pan Mode"
            >
              {isPanningMode ? <MousePointer className="h-4 w-4" /> : <Move className="h-4 w-4" />}
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none"
              onClick={handleFit}
              title="Recenter"
            >
              <Target className="h-4 w-4" />
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none rounded-r-md"
              onClick={() => setIsExpanded(!isExpanded)}
              title="Toggle Fullscreen"
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Inspector Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-border/60 p-5 bg-background shadow-sm">
            <div className="mb-4 text-xs font-bold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5 border-b border-border/50 pb-2">
              <span>Inspector</span>
            </div>
            {!selectedStep ? (
              <p className="text-sm text-muted-foreground">Select a step on the canvas to edit it.</p>
            ) : selectedStep.kind === "condition" ? (
              selectedStep.conditionType === "custom_condition" ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Select field</Label>
                    <Select
                      value={selectedStep.field || "email"}
                      onValueChange={(val) => {
                        const fieldLabel = RECIPIENT_FIELDS.find(f => f.value === val)?.label || val;
                        const opLabel = CONDITION_OPERATORS.find(op => op.value === (selectedStep.operator || "not_empty"))?.label || "not empty";
                        const valueStr = ["equal", "not_equal", "contains"].includes(selectedStep.operator || "not_empty") ? ` "${selectedStep.value || ""}"` : "";
                        handleUpdateStep(selectedStep.id, {
                          field: val,
                          label: `If recipient ${fieldLabel} ${opLabel}${valueStr}`
                        });
                      }}
                    >
                      <SelectTrigger className="w-full h-11 text-sm px-4">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RECIPIENT_FIELDS.map(f => (
                          <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Condition</Label>
                    <Select
                      value={selectedStep.operator || "not_empty"}
                      onValueChange={(val) => {
                        const fieldLabel = RECIPIENT_FIELDS.find(f => f.value === (selectedStep.field || "email"))?.label || (selectedStep.field || "email");
                        const opLabel = CONDITION_OPERATORS.find(op => op.value === val)?.label || val;
                        const valueStr = ["equal", "not_equal", "contains"].includes(val) ? ` "${selectedStep.value || ""}"` : "";
                        handleUpdateStep(selectedStep.id, {
                          operator: val,
                          label: `If recipient ${fieldLabel} ${opLabel}${valueStr}`
                        });
                      }}
                    >
                      <SelectTrigger className="w-full h-11 text-sm px-4">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONDITION_OPERATORS.map(op => (
                          <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {["equal", "not_equal", "contains"].includes(selectedStep.operator || "not_empty") && (
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Value</Label>
                      <Input
                        className="h-11 text-sm px-4"
                        placeholder="Enter value..."
                        value={selectedStep.value || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          const fieldLabel = RECIPIENT_FIELDS.find(f => f.value === (selectedStep.field || "email"))?.label || (selectedStep.field || "email");
                          const opLabel = CONDITION_OPERATORS.find(op => op.value === (selectedStep.operator || "equal"))?.label || "equals";
                          handleUpdateStep(selectedStep.id, {
                            value: val,
                            label: `If recipient ${fieldLabel} ${opLabel} "${val}"`
                          });
                        }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Label className="text-sm font-semibold">Condition Type</Label>
                  <Input
                    className="h-11 text-sm px-4 bg-muted/30 cursor-not-allowed"
                    disabled
                    value={selectedStep.label || "Branching Condition"}
                  />
                  <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-xs text-muted-foreground mt-2 leading-relaxed">
                    <div className="mb-1 font-bold text-foreground text-sm">
                      {selectedStep.label || "Branching Condition"}
                    </div>
                    Checks if the contact meets this criteria before continuing the sequence flow.
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Label</Label>
                    <Input
                      className="h-11 text-sm px-4"
                      value={selectedStep.label ?? ""}
                      onChange={(e) => handleUpdateStep(selectedStep.id, { label: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Wait Time</Label>
                    <div className="grid grid-cols-[1fr_120px] gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={60}
                        className="h-11 text-sm px-4"
                        value={selectedStep.delayDays ?? 0}
                        onChange={(e) => handleUpdateStep(selectedStep.id, { delayDays: Number(e.target.value) })}
                      />
                      <Select
                        value={selectedStep.delayUnit || "days"}
                        onValueChange={(val: "minutes" | "hours" | "days") =>
                          handleUpdateStep(selectedStep.id, { delayUnit: val })
                        }
                      >
                        <SelectTrigger className="h-11 text-sm px-3">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="minutes">Minutes</SelectItem>
                          <SelectItem value="hours">Hours</SelectItem>
                          <SelectItem value="days">Days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                {selectedStep.kind === "email" && (
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Email Subject (optional)</Label>
                    <Input
                      className="h-11 text-sm px-4"
                      placeholder="Quick question about {{company}}"
                      value={selectedStep.subject ?? ""}
                      onChange={(e) => handleUpdateStep(selectedStep.id, { subject: e.target.value })}
                    />
                  </div>
                )}
                {(selectedStep.kind === "linkedin_message" ||
                  selectedStep.kind === "email" ||
                  selectedStep.kind === "linkedin_invitation") && (
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Message body</Label>
                    <Textarea
                      rows={8}
                      className="text-sm p-4 min-h-[180px]"
                      placeholder="Hi {{firstName}}, …"
                      value={selectedStep.note ?? ""}
                      onChange={(e) => handleUpdateStep(selectedStep.id, { note: e.target.value })}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Step Selector Modal — layout mirrors Skoop StepSelector.js */}
      <Dialog open={isAddStepOpen} onOpenChange={setIsAddStepOpen}>
        <DialogContent className="max-w-[960px] max-h-[90vh] overflow-y-auto p-0" hideCloseButton>
          {/* Top banner — green border, like Skoop */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-5 border border-emerald-500/40 bg-emerald-500/5 rounded-t-lg mx-4 mt-4">
            <div>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                Build my campaign manually
                <Sparkles className="h-4 w-4 text-emerald-500" />
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeSelectorTab === "steps"
                  ? "Start by choosing your sequence's first step"
                  : "Add conditions to your sequence and create decision branches"}
              </p>
            </div>

            {/* Steps / Conditions tab switcher */}
            <div className="flex items-center bg-muted/60 border border-border rounded-xl p-1 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSelectorTab("steps")}
                className={cn(
                  "px-5 py-1.5 rounded-lg text-xs font-semibold transition-all",
                  activeSelectorTab === "steps"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Steps
              </button>
              <button
                type="button"
                onClick={() => setActiveSelectorTab("conditions")}
                className={cn(
                  "px-5 py-1.5 rounded-lg text-xs font-semibold transition-all",
                  activeSelectorTab === "conditions"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Conditions
              </button>
            </div>
          </div>

          {/* Loading state */}
          {stepTypesLoading && (
            <div className="flex items-center justify-center p-12 text-sm text-muted-foreground">
              Loading steps…
            </div>
          )}

          {!stepTypesLoading && activeSelectorTab === "steps" && (
            <div className="flex gap-4 p-4">
              {/* Left: Automatic Steps (Email & LinkedIn) — mirrors Skoop Grid item xs=12 md=7 */}
              <div className="flex-1 min-w-0 rounded-xl border border-border/60 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60">
                  <span className="text-sm font-semibold text-foreground">Automatic Steps</span>
                </div>
                <div className="p-4 space-y-5">

                  {/* Email & Messaging — sm:grid-cols-2 */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Email &amp; Messaging
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {emailMsgSteps.map((st) => {
                        const meta = getVisualDetails(st.typeName as any);
                        const isComingSoon = st.typeName === "whatsapp" || st.typeName === "sms";
                        return (
                          <button
                            key={st.id}
                            type="button"
                            disabled={isComingSoon}
                            onClick={isComingSoon ? undefined : () => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all group w-full",
                              isComingSoon ? "opacity-50 cursor-not-allowed" : "hover:border-primary/40 hover:bg-accent/30 cursor-pointer"
                            )}
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                              <meta.icon className={cn("h-4 w-4", meta.tone)} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                  {st.displayName}
                                </span>
                                {isComingSoon && (
                                  <span className="rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide bg-muted text-muted-foreground whitespace-nowrap">
                                    Soon
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                                {st.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <hr className="border-border/60" />

                  {/* LinkedIn — sm:grid-cols-2 */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      LinkedIn
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {linkedInSteps.map((st) => {
                        const meta = getVisualDetails(st.typeName as any);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                            className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                              <meta.icon className={cn("h-4 w-4", meta.tone)} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                                {st.displayName.replace(/^LinkedIn\s+/i, "")}
                              </span>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                                {st.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Manual Execution — mirrors Skoop Grid item xs=12 md=5 */}
              <div className="w-56 shrink-0 rounded-xl border border-border/60 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60">
                  <span className="text-sm font-semibold text-foreground">Manual execution</span>
                </div>
                <div className="p-3 flex flex-col gap-2">
                  {manualSteps.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {!stepTypesLoading && activeSelectorTab === "conditions" && (
            <div className="p-4 space-y-5">
              {/* Recipient Information — md:grid-cols-3 */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Recipient information
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {recipientInfoConditions.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-border/60" />

              {/* Recipient Actions — md:grid-cols-3 */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Recipient actions
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {recipientActionConditions.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-border/60" />

              {/* Communication — md:grid-cols-3 */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Communication (Call, WhatsApp &amp; SMS)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {callSmsConditions.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="h-2" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
