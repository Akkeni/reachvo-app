import { useState } from "react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type StageType = "open" | "won" | "lost";
type Stage = { id: string; name: string; color: string; type: StageType };

const PRESET_COLORS = ["#94a3b8", "#3b82f6", "#8b5cf6", "#f59e0b", "#10b981", "#ef4444"];

const INITIAL: Stage[] = [
  { id: "s1", name: "Prospect", color: "#94a3b8", type: "open" },
  { id: "s2", name: "Qualified", color: "#3b82f6", type: "open" },
  { id: "s3", name: "Proposal Sent", color: "#8b5cf6", type: "open" },
  { id: "s4", name: "Negotiation", color: "#f59e0b", type: "open" },
  { id: "s5", name: "Won", color: "#10b981", type: "won" },
  { id: "s6", name: "Lost", color: "#ef4444", type: "lost" },
];

export function PipelineStageEditor({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [stages, setStages] = useState<Stage[]>(INITIAL);

  const update = (id: string, patch: Partial<Stage>) =>
    setStages((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const remove = (id: string) => setStages((s) => s.filter((x) => x.id !== id));

  const add = () =>
    setStages((s) => {
      const idx = s.findIndex((x) => x.type !== "open");
      const next: Stage = { id: `s${Date.now()}`, name: "New Stage", color: PRESET_COLORS[0], type: "open" };
      const copy = [...s];
      copy.splice(idx === -1 ? copy.length : idx, 0, next);
      return copy;
    });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full max-w-md flex-col p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border/60 p-4">
          <SheetTitle>Edit Pipeline Stages</SheetTitle>
          <SheetDescription>Reorder, rename, and recolor your deal stages.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {stages.map((s) => {
            const locked = s.type !== "open";
            return (
              <div key={s.id} className="flex items-center gap-2 rounded-md border border-border/60 bg-background p-2">
                <GripVertical className={cn("h-4 w-4 text-muted-foreground", !locked && "cursor-grab")} />
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      className="h-5 w-5 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: s.color }}
                      aria-label="Pick color"
                    />
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-2" align="start">
                    <div className="flex gap-1.5">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => update(s.id, { color: c })}
                          className={cn("h-6 w-6 rounded-full border-2 transition", s.color === c ? "border-foreground" : "border-transparent")}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
                <Input
                  value={s.name}
                  onChange={(e) => update(s.id, { name: e.target.value })}
                  disabled={locked}
                  className="h-8 flex-1 border-transparent bg-transparent px-2 focus:border-input focus:bg-background"
                />
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] uppercase",
                    s.type === "won" && "border-emerald-500/40 text-emerald-600",
                    s.type === "lost" && "border-red-500/40 text-red-600",
                  )}
                >
                  {s.type}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  disabled={locked}
                  onClick={() => remove(s.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}

          <Button variant="outline" className="w-full" onClick={add}>
            <Plus className="mr-1 h-4 w-4" /> Add Stage
          </Button>
        </div>

        <SheetFooter className="border-t border-border/60 p-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-gradient-primary text-primary-foreground" onClick={() => { toast.success("Pipeline updated"); onOpenChange(false); }}>Save Changes</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
