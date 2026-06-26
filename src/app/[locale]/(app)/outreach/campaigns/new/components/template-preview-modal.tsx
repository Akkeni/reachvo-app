"use client";

import React, { useState, useRef, useEffect } from "react";
import { ZoomIn, ZoomOut, Target, Maximize2, Minimize2, Clock } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SeqStep, STEP_PALETTE, getVisualDetails } from "./sequence-step/node-types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface TemplatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateName: string;
  steps: SeqStep[];
}

interface LayoutNode {
  step: SeqStep;
  x: number;
  y: number;
}

interface LayoutLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  dashed?: boolean;
}

const CARD_WIDTH = 200;
const CARD_HEIGHT = 60;
const VERTICAL_GAP = 100;
const SPLIT_VERTICAL_GAP = 90;
const DX_BY_DEPTH = [390, 220, 130, 70];

export function TemplatePreviewModal({ isOpen, onClose, templateName, steps }: TemplatePreviewModalProps) {
  const [zoom, setZoom] = useState<number>(0.8);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 20 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Reset zoom and center when the template changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setZoom(0.85);
      setPanOffset({ x: 0, y: 20 });
    }
  }, [isOpen, templateName]);

  // Recursively calculate nodes and lines layout coordinates
  const nodes: LayoutNode[] = [];
  const lines: LayoutLine[] = [];

  function calculateLayout(
    parentId: string | null,
    branch: "main" | "yes" | "no",
    x: number,
    y: number,
    depth: number
  ): number {
    const current = steps.filter((s) => s.parent_step_id === parentId && s.branch === branch);
    let currentY = y;
    const dx = DX_BY_DEPTH[depth] || 120;

    if (current.length === 0) {
      // If a branch is empty, we draw a small "end" placeholder dot
      if (branch === "yes" || branch === "no") {
        nodes.push({
          step: {
            id: `end_${parentId}_${branch}`,
            kind: "end",
            branch,
            parent_step_id: parentId,
          },
          x,
          y: currentY + 20,
        });
        return currentY + 20 + 20; // returns y coordinate after the end dot
      }
      return currentY;
    }

    for (const s of current) {
      nodes.push({ step: s, x, y: currentY });

      const isCond = s.kind === "condition";
      const nextY = currentY + CARD_HEIGHT + VERTICAL_GAP;

      if (isCond) {
        const splitY = currentY + CARD_HEIGHT + SPLIT_VERTICAL_GAP;

        // Yes Branch Connection
        lines.push({
          x1: x,
          y1: currentY + CARD_HEIGHT,
          x2: x - dx,
          y2: splitY,
          label: "Yes",
        });

        // No Branch Connection
        lines.push({
          x1: x,
          y1: currentY + CARD_HEIGHT,
          x2: x + dx,
          y2: splitY,
          label: "No",
        });

        // Layout children branches
        const yesMaxY = calculateLayout(s.id, "yes", x - dx, splitY, depth + 1);
        const noMaxY = calculateLayout(s.id, "no", x + dx, splitY, depth + 1);

        const branchMaxY = Math.max(yesMaxY, noMaxY);
        const mergeY = branchMaxY + VERTICAL_GAP;

        // Draw straight vertical reconnecting line if subsequent main steps exist
        const mainChildren = steps.filter(
          (child) => child.parent_step_id === s.id && child.branch === "main"
        );
        if (mainChildren.length > 0) {
          lines.push({
            x1: x,
            y1: currentY + CARD_HEIGHT,
            x2: x,
            y2: mergeY,
          });
        }

        // Layout main steps after condition
        currentY = calculateLayout(s.id, "main", x, mergeY, depth);
      } else {
        const mainChildren = steps.filter(
          (child) => child.parent_step_id === s.id && child.branch === "main"
        );
        if (mainChildren.length > 0) {
          lines.push({
            x1: x,
            y1: currentY + CARD_HEIGHT,
            x2: x,
            y2: nextY,
          });
        }
        currentY = calculateLayout(s.id, "main", x, nextY, depth);
      }
    }

    return currentY + CARD_HEIGHT;
  }

  // Calculate full layout starting from center (x = 600)
  const totalHeight = steps.length > 0 ? calculateLayout(null, "main", 600, 40, 0) : 100;

  // Find min and max bounds for centering / styling
  const xCoords = nodes.map((n) => n.x);
  const minX = Math.min(...xCoords, 300) - 200;
  const maxX = Math.max(...xCoords, 900) + 200;
  const totalWidth = maxX - minX;

  // Zoom control handlers
  const handleZoomIn = () => setZoom((z) => Math.min(2.0, z + 0.15));
  const handleZoomOut = () => setZoom((z) => Math.max(0.3, z - 0.15));
  const handleReset = () => {
    setZoom(0.85);
    setPanOffset({ x: 0, y: 20 });
  };

  // Mouse pan event handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Wheel zoom / pan
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const zoomFactor = 0.05;
      if (e.deltaY < 0) {
        setZoom((z) => Math.min(2.0, z + zoomFactor));
      } else {
        setZoom((z) => Math.max(0.3, z - zoomFactor));
      }
    } else {
      setPanOffset((prev) => ({
        x: prev.x - e.deltaX * 0.7,
        y: prev.y - e.deltaY * 0.7,
      }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent hideCloseButton={true} className={cn(
        "p-0 flex flex-col overflow-hidden bg-background border border-border/80 shadow-2xl transition-all duration-300",
        isExpanded
          ? "max-w-full w-screen h-screen rounded-none"
          : "max-w-[90vw] w-[1100px] h-[85vh] rounded-2xl"
      )}>
        <DialogTitle className="sr-only">{templateName} Flowchart Preview</DialogTitle>
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-muted/20">
          <div>
            <h3 className="text-lg font-bold text-foreground">{templateName}</h3>
            <p className="text-xs text-muted-foreground">Flowchart Preview • Drag to pan, scroll/pinch to zoom.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-border bg-background p-0.5 shadow-sm">
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="px-2 text-xs font-semibold text-muted-foreground w-12 text-center select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <div className="h-4 w-px bg-border mx-1" />
              <button
                type="button"
                onClick={handleReset}
                className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Recenter"
              >
                <Target className="h-4 w-4" />
              </button>
              <div className="h-4 w-px bg-border mx-1" />
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title={isExpanded ? "Minimize preview" : "Maximize preview"}
              >
                {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        <div
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className={cn(
            "flex-1 relative overflow-hidden bg-slate-50/50 dark:bg-zinc-950/20 select-none",
            isDragging ? "cursor-grabbing" : "cursor-grab"
          )}
        >
          {/* Subtle grid pattern background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

          {/* Flow Container */}
          <div
            className="absolute origin-top-left transition-transform duration-75 ease-out"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
              width: totalWidth,
              height: totalHeight + 100,
              left: `calc(50% - ${600}px)`, // Centers the virtual layout (initial X=600)
            }}
          >
            {/* SVG lines in background */}
            <svg
              className="absolute inset-0 pointer-events-none overflow-visible"
              style={{ width: "100%", height: "100%" }}
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 2 L 8 5 L 0 8 z" fill="var(--border)" className="fill-border" />
                </marker>
              </defs>
              
              {lines.map((line, idx) => {
                // Calculate curve or straight lines
                const midY = line.y1 + (line.y2 - line.y1) / 2;
                
                // If it is a split, draw a curved path
                let pathD = `M ${line.x1} ${line.y1} L ${line.x2} ${line.y2}`;
                if (line.x1 !== line.x2) {
                  pathD = `M ${line.x1} ${line.y1} C ${line.x1} ${midY}, ${line.x2} ${midY}, ${line.x2} ${line.y2}`;
                }

                return (
                  <g key={idx}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="currentColor"
                      className="text-border dark:text-border/60"
                      strokeWidth="2"
                      strokeDasharray={line.dashed ? "4 4" : undefined}
                      markerEnd={!line.dashed ? "url(#arrow)" : undefined}
                    />
                    
                    {line.label && (
                      <g transform={`translate(${(line.x1 + line.x2) / 2}, ${midY})`}>
                        <rect
                          x="-14"
                          y="-8"
                          width="28"
                          height="16"
                          rx="4"
                          fill="var(--background)"
                          className="fill-background stroke-border"
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="text-[9px] font-bold fill-muted-foreground"
                          style={{ fontSize: 9 }}
                        >
                          {line.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Absolutely positioned nodes */}
            {nodes.map((node) => {
              const { step, x, y } = node;

              if (step.kind === "end") {
                return (
                  <div
                    key={step.id}
                    className="absolute flex flex-col items-center translate-x-[-50%] translate-y-[-50%] pointer-events-none"
                    style={{ left: x, top: y }}
                  >
                    <div className="w-3 h-3 rounded-full bg-border" />
                    <span className="text-[9px] text-muted-foreground mt-1 font-semibold uppercase tracking-wider">End</span>
                  </div>
                );
              }

              const meta = getVisualDetails(step.kind === "condition" ? (step.conditionType as any) : step.kind);
              const Icon = meta.icon;
              
              const isLinkedinInvite = step.kind === "linkedin_invitation";
              const delay = step.delayDays ?? 0;
              const unit = step.delayUnit ?? "days";
              let delayLabel = "";
              if (delay > 0) {
                const plural = delay !== 1 ? "s" : "";
                const unitLabel = unit === "minutes" ? "min" : unit === "hours" ? `hour${plural}` : `day${plural}`;
                delayLabel = `Wait ${delay} ${unitLabel}`;
              } else if (step.parent_step_id !== null && step.branch === "main") {
                delayLabel = "Immediately";
              }

              return (
                <div
                  key={step.id}
                  className="absolute flex flex-col items-center w-[200px]"
                  style={{ left: x - CARD_WIDTH / 2, top: y }}
                >
                  {/* Delay Badge */}
                  {delayLabel && (
                    <div className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full border border-border/80 bg-background px-2 py-0.5 text-[9px] text-muted-foreground shadow-sm font-medium whitespace-nowrap z-10">
                      <Clock className="h-2.5 w-2.5 text-muted-foreground/60" />
                      {delayLabel}
                    </div>
                  )}

                  {/* Node Card */}
                  <div
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border border-border border-l-4 bg-card p-2.5 w-full h-[60px] shadow-sm select-none",
                      meta.color
                    )}
                  >
                    <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-md text-xs", meta.bg)}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-foreground">
                        {step.label || meta.label}
                      </div>
                      <div className="truncate text-[10px] text-muted-foreground leading-normal mt-0.5">
                        {step.kind === "condition"
                          ? `Condition: ${meta.label}`
                          : isLinkedinInvite
                          ? "Send invitation request"
                          : step.kind.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
