import { useMemo, useState } from "react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, X, Users } from "lucide-react";
import { toast } from "sonner";

const FIELDS = ["Job Title", "Company", "Location", "Connection Status", "Lead Score", "Campaign", "Tag", "Last Activity"];
const OPERATORS = ["is", "is not", "contains", "greater than", "less than"];

type Filter = { id: string; field: string; op: string; value: string };

export function SegmentBuilder({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [name, setName] = useState("Untitled segment");
  const [filters, setFilters] = useState<Filter[]>([
    { id: "f1", field: "Job Title", op: "contains", value: "Founder" },
  ]);

  const matches = useMemo(() => {
    // mock count based on filter complexity
    return Math.max(12, 400 - filters.length * 80 - (filters[0]?.value.length ?? 0) * 4);
  }, [filters]);

  const update = (id: string, patch: Partial<Filter>) =>
    setFilters((fs) => fs.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full max-w-lg flex-col p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border/60 p-4">
          <SheetTitle>Build Segment</SheetTitle>
          <SheetDescription>Filter contacts dynamically to create a saved list.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <div className="space-y-1.5">
            <Label>Segment name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Filters</div>
            {filters.map((f) => (
              <div key={f.id} className="grid grid-cols-[1fr,1fr,1.2fr,auto] gap-2">
                <Select value={f.field} onValueChange={(v) => update(f.id, { field: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{FIELDS.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={f.op} onValueChange={(v) => update(f.id, { op: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{OPERATORS.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                </Select>
                <Input value={f.value} onChange={(e) => update(f.id, { value: e.target.value })} placeholder="Value" />
                <Button variant="ghost" size="icon" onClick={() => setFilters((fs) => fs.filter((x) => x.id !== f.id))}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFilters((fs) => [...fs, { id: `f${Date.now()}`, field: "Company", op: "contains", value: "" }])}
            >
              <Plus className="mr-1 h-4 w-4" /> Add Filter
            </Button>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/40 p-4">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-gradient-primary text-primary-foreground">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xl font-semibold">{matches.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">Matching contacts (live preview)</div>
            </div>
          </div>
        </div>

        <SheetFooter className="border-t border-border/60 p-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-gradient-primary text-primary-foreground" onClick={() => { toast.success(`Saved segment "${name}"`); onOpenChange(false); }}>Save Segment</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
