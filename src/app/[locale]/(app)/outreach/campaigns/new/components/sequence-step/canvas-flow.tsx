"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus, GripVertical, Clock } from "lucide-react";
import {
  SeqStep,
  SequenceNode,
  ConditionNode,
  Connector,
} from "./node-types";

function StepDelayBadge({
  delayDays,
  delayUnit,
  onClick,
}: {
  delayDays?: number;
  delayUnit?: "minutes" | "hours" | "days";
  onClick: () => void;
}) {
  const time = delayDays ?? 0;
  const unit = delayUnit ?? "days";
  
  let unitLabel = "day";
  if (unit === "minutes") {
    unitLabel = "minute";
  } else if (unit === "hours") {
    unitLabel = "hour";
  }

  const plural = time !== 1 ? "s" : "";

  return (
    <div className="flex items-center justify-center my-1 select-none">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        className="flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3 py-1 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors shadow-sm cursor-pointer"
      >
        <Clock className="h-3 w-3 text-muted-foreground/60" />
        {time === 0 ? "Immediately" : `Wait ${time} ${unitLabel}${plural}`}
      </button>
    </div>
  );
}

// ─── Unified Draggable Node Wrapper ──────────────────────────────────────────
// Mirrors Skoop's SortableStepNode: ALL step types (including conditions) go
// through this wrapper so every step is draggable via the grip handle.
function SortableStepNode({
  step,
  selectedId,
  onSelect,
  onRemove,
  onCopy,
  onInsertBefore,
  children,
}: {
  step: SeqStep;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onRemove: (id: string) => void;
  onCopy: (id: string) => void;
  onInsertBefore: () => void;
  children: (
    dragAttributes: Record<string, any>,
    dragListeners: Record<string, any> | undefined
  ) => React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative flex flex-col items-center w-full group/sortable"
    >
      {/* Insert-before connector + [+] button */}
      <div className="flex flex-col items-center select-none w-full">
        <Connector />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onInsertBefore();
          }}
          aria-label="Insert step before"
          className="grid h-6 w-6 place-items-center rounded-full border border-dashed border-primary bg-background text-primary hover:bg-primary/15 transition-all shadow-sm z-10 scale-90 group-hover/sortable:scale-100 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <Connector />
      </div>

      {/* Render the card — pass drag bindings into the child via render-prop */}
      <div className="w-full flex flex-col items-center">
        {children(attributes, listeners)}
      </div>
    </div>
  );
}

// ─── Corner Connectors (Skoop-identical rounded-border arcs) ─────────────────
// YES (left column): arc from center-top going left then down
function YesCornerTop() {
  return (
    <div className="w-full flex" style={{ height: 24 }}>
      <div style={{ width: "calc(50% - 1px)" }} />
      <div
        style={{
          width: "calc(50% + 1px)",
          borderTop: "2px solid var(--border)",
          borderLeft: "2px solid var(--border)",
          borderTopLeftRadius: 12,
        }}
      />
    </div>
  );
}
function YesCornerBottom() {
  return (
    <div className="w-full flex" style={{ height: 24 }}>
      <div style={{ width: "calc(50% - 1px)" }} />
      <div
        style={{
          width: "calc(50% + 1px)",
          borderLeft: "2px solid var(--border)",
          borderBottom: "2px solid var(--border)",
          borderBottomLeftRadius: 12,
        }}
      />
    </div>
  );
}
// NO (right column): arc from center-top going right then down
function NoCornerTop() {
  return (
    <div className="w-full flex" style={{ height: 24 }}>
      <div
        style={{
          width: "calc(50% + 1px)",
          borderTop: "2px solid var(--border)",
          borderRight: "2px solid var(--border)",
          borderTopRightRadius: 12,
        }}
      />
      <div style={{ width: "calc(50% - 1px)" }} />
    </div>
  );
}
function NoCornerBottom() {
  return (
    <div className="w-full flex" style={{ height: 24 }}>
      <div
        style={{
          width: "calc(50% + 1px)",
          borderRight: "2px solid var(--border)",
          borderBottom: "2px solid var(--border)",
          borderBottomRightRadius: 12,
        }}
      />
      <div style={{ width: "calc(50% - 1px)" }} />
    </div>
  );
}

// ─── Main Recursive Renderer ──────────────────────────────────────────────────
export function RenderSequenceFlow({
  steps,
  parentId,
  branch,
  selectedId,
  onSelect,
  onRemove,
  onAddStep,
  onCopy,
  hasSubsequentSibling = false,
}: {
  steps: SeqStep[];
  parentId: string | null;
  branch: "main" | "yes" | "no";
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onRemove: (id: string) => void;
  onAddStep: (
    parentId: string | null,
    branch: "main" | "yes" | "no",
    insertBeforeId: string | null
  ) => void;
  onCopy: (id: string) => void;
  hasSubsequentSibling?: boolean;
}) {
  const currentLevelSteps = steps.filter(
    (s) => s.parent_step_id === parentId && s.branch === branch
  );

  // ── Empty branch: just a short line + [+] button (Skoop-style, no label) ───
  if (currentLevelSteps.length === 0 && !hasSubsequentSibling) {
    return (
      <div className="flex flex-col items-center w-full">
        <div style={{ width: 2, height: 16, background: "var(--border)" }} />
        <button
          type="button"
          onClick={() => onAddStep(parentId, branch, null)}
          aria-label="Add step"
          className="grid h-6 w-6 place-items-center rounded-full border border-dashed border-primary bg-background text-primary hover:bg-primary/10 transition-colors shadow-sm z-10 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  if (currentLevelSteps.length === 0) return null;

  // ── Render steps ─────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col items-center w-full animate-in fade-in duration-200">
      {currentLevelSteps.map((s, i) => {
        const isLastStep = i === currentLevelSteps.length - 1;
        const stepHasSubsequentSibling = !isLastStep || hasSubsequentSibling;

        // ── CONDITION STEP ────────────────────────────────────────────────────
        // Wrap in SortableStepNode so it gets the drag handle, exactly like
        // Skoop wraps all step types (incl. conditions) in SortableStepNode.
        if (s.kind === "condition") {
          return (
            <div key={s.id} className="flex flex-col items-center w-full">
              <SortableStepNode
                step={s}
                selectedId={selectedId}
                onSelect={onSelect}
                onRemove={onRemove}
                onCopy={onCopy}
                onInsertBefore={() =>
                  onAddStep(s.parent_step_id, s.branch, s.id)
                }
              >
                {(dragAttributes, dragListeners) => (
                  <div className="relative flex items-center w-full max-w-[340px]">
                    {/* Drag handle for condition steps — outside the card on the left */}
                    <div
                      {...dragAttributes}
                      {...dragListeners}
                      className="absolute left-[-28px] cursor-grab active:cursor-grabbing p-1.5 text-muted-foreground/40 hover:text-foreground opacity-0 group-hover/sortable:opacity-100 transition-opacity"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </div>
                    <div className="w-full">
                      <ConditionNode
                        node={{
                          id: s.id,
                          kind: "condition",
                          label: s.label || "Condition",
                          preview: s.conditionType
                            ? `Check: ${s.conditionType}`
                            : "Choose condition type",
                          conditionType: s.conditionType,
                        }}
                        selected={selectedId === s.id}
                        onSelect={onSelect}
                        onRemove={() => onRemove(s.id)}
                      />
                    </div>
                  </div>
                )}
              </SortableStepNode>

              {/* Vertical stem below the condition card */}
              <div style={{ width: 2, height: 16, background: "var(--border)" }} />

              {/*
               * ── YES / NO columns ─────────────────────────────────────────
               * `alignItems: stretch` on the row + `flex: 1` on each column
               * ensures both columns are always the same height, regardless
               * of how tall their content is. Mirrors Skoop lines 365–397.
               */}
              <div
                className="flex w-full"
                style={{ alignItems: "stretch", minWidth: 880 }}
              >
                {/* YES column (left) */}
                <div className="flex flex-col items-center" style={{ flex: 1, minWidth: 440 }}>
                  <YesCornerTop />
                  <div
                    className="px-3 py-0.5 rounded-full text-[11px] font-bold z-10 border select-none"
                    style={{
                      background: "hsl(142 76% 36% / 0.12)",
                      color: "hsl(142 76% 36%)",
                      borderColor: "hsl(142 76% 36% / 0.3)",
                    }}
                  >
                    Yes
                  </div>
                  <div style={{ width: 2, height: 12, background: "var(--border)" }} />
                  <RenderSequenceFlow
                    steps={steps}
                    parentId={s.id}
                    branch="yes"
                    selectedId={selectedId}
                    onSelect={onSelect}
                    onRemove={onRemove}
                    onAddStep={onAddStep}
                    onCopy={onCopy}
                    hasSubsequentSibling={false}
                  />
                  {/*
                   * KEY: flex-1 stretching line — grows to match the taller
                   * sibling column so both columns are equal height.
                   * Mirrors Skoop line 375: <Box flex={1} width="2px" ... />
                   */}
                  <div style={{ flex: 1, width: 2, minHeight: 16, background: "var(--border)" }} />
                  <YesCornerBottom />
                </div>

                {/* NO column (right) */}
                <div className="flex flex-col items-center" style={{ flex: 1, minWidth: 440 }}>
                  <NoCornerTop />
                  <div
                    className="px-3 py-0.5 rounded-full text-[11px] font-bold z-10 border select-none"
                    style={{
                      background: "hsl(0 72% 51% / 0.1)",
                      color: "hsl(0 72% 51%)",
                      borderColor: "hsl(0 72% 51% / 0.3)",
                    }}
                  >
                    No
                  </div>
                  <div style={{ width: 2, height: 12, background: "var(--border)" }} />
                  <RenderSequenceFlow
                    steps={steps}
                    parentId={s.id}
                    branch="no"
                    selectedId={selectedId}
                    onSelect={onSelect}
                    onRemove={onRemove}
                    onAddStep={onAddStep}
                    onCopy={onCopy}
                    hasSubsequentSibling={false}
                  />
                  {/*
                   * KEY: flex-1 stretching line — mirrors Skoop line 391.
                   */}
                  <div style={{ flex: 1, width: 2, minHeight: 16, background: "var(--border)" }} />
                  <NoCornerBottom />
                </div>
              </div>

              {/* Vertical stem reconnecting both branches after merge */}
              <div style={{ width: 2, height: 16, background: "var(--border)" }} />

              {/* Steps that follow this condition on the main branch */}
              <RenderSequenceFlow
                steps={steps}
                parentId={s.id}
                branch="main"
                selectedId={selectedId}
                onSelect={onSelect}
                onRemove={onRemove}
                onAddStep={onAddStep}
                onCopy={onCopy}
                hasSubsequentSibling={stepHasSubsequentSibling}
              />
            </div>
          );
        }

        // ── REGULAR (action / delay) STEP ────────────────────────────────────
        return (
          <div key={s.id} className="flex flex-col items-center w-full">
            <SortableStepNode
              step={s}
              selectedId={selectedId}
              onSelect={onSelect}
              onRemove={onRemove}
              onCopy={onCopy}
              onInsertBefore={() =>
                onAddStep(s.parent_step_id, s.branch, s.id)
              }
            >
              {(dragAttributes, dragListeners) => (
                <div className="flex flex-col items-center w-full max-w-[340px]">
                  <StepDelayBadge
                    delayDays={s.delayDays}
                    delayUnit={s.delayUnit}
                    onClick={() => onSelect(s.id)}
                  />
                  <div className="relative flex items-center w-full">
                    {/* Drag handle for regular steps — outside the card on the left */}
                    <div
                      {...dragAttributes}
                      {...dragListeners}
                      className="absolute left-[-28px] cursor-grab active:cursor-grabbing p-1.5 text-muted-foreground/40 hover:text-foreground opacity-0 group-hover/sortable:opacity-100 transition-opacity"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </div>
                    <div className="w-full">
                      <SequenceNode
                        step={s}
                        selected={selectedId === s.id}
                        onClick={() => onSelect(s.id)}
                        onRemove={() => onRemove(s.id)}
                        onCopy={() => onCopy(s.id)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </SortableStepNode>

            {/* Steps that follow this step on main branch */}
            <RenderSequenceFlow
              steps={steps}
              parentId={s.id}
              branch="main"
              selectedId={selectedId}
              onSelect={onSelect}
              onRemove={onRemove}
              onAddStep={onAddStep}
              onCopy={onCopy}
              hasSubsequentSibling={stepHasSubsequentSibling}
            />
          </div>
        );
      })}
    </div>
  );
}
