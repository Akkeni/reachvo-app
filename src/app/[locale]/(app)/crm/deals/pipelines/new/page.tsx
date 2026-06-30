"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { GripVertical, Plus, Trash2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

type Stage = { id: string; name: string; probability: number; locked?: "won" | "lost" };

const INITIAL: Stage[] = [
  { id: "s1", name: "New Lead", probability: 10 },
  { id: "s2", name: "Qualified", probability: 30 },
  { id: "s3", name: "Proposal Sent", probability: 50 },
  { id: "s4", name: "Negotiation", probability: 75 },
  { id: "swon", name: "Won", probability: 100, locked: "won" },
  { id: "slost", name: "Lost", probability: 0, locked: "lost" },
];

export default function NewPipelinePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [stages, setStages] = useState<Stage[]>(INITIAL);
  const [saving, setSaving] = useState(false);

  function update(id: string, patch: Partial<Stage>) {
    setStages((p) => p.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function remove(id: string) { 
    setStages((p) => p.filter((s) => s.id !== id)); 
  }

  function addStage() {
    const open = stages.filter((s) => !s.locked);
    const won = stages.find((s) => s.locked === "won");
    const lost = stages.find((s) => s.locked === "lost");
    setStages([...open, { id: `s${Date.now()}`, name: "New Stage", probability: 50 }, ...(won ? [won] : []), ...(lost ? [lost] : [])]);
  }

  async function save() {
    if (!name.trim()) { 
      toast.error("Pipeline name is required"); 
      return; 
    }
    setSaving(true);

    try {
      const res = await fetch("/api/crm/pipelines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, isDefault, stages }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Pipeline created successfully");
        router.push("/crm/deals");
      } else {
        toast.error(data.error || "Failed to create pipeline");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to save pipeline");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Create Pipeline" description="Set up a new pipeline and configure its stages" />

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Pipeline Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5 max-w-md">
            <Label>Pipeline Name <span className="text-destructive">*</span></Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Enterprise Sales" />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/60 p-3 max-w-md">
            <div>
              <div className="text-sm font-medium">Set as default pipeline</div>
              <div className="text-xs text-muted-foreground">New deals will use this pipeline by default</div>
            </div>
            <Switch checked={isDefault} onCheckedChange={setIsDefault} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Pipeline Stages</CardTitle>
            <Badge variant="outline">{stages.length} stages</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {stages.map((s) => (
            <div key={s.id} className={cn("flex items-center gap-3 rounded-lg border border-border/60 bg-card p-3 transition-all duration-200", s.locked && "bg-muted/30")}>
              <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
              <div className="flex-1 grid gap-3 sm:grid-cols-[1fr_2fr]">
                <div className="flex items-center gap-2">
                  <Input value={s.name} disabled={!!s.locked} onChange={(e) => update(s.id, { name: e.target.value })} />
                  {s.locked && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
                </div>
                <div className="flex items-center gap-3">
                  <Slider value={[s.probability]} onValueChange={(v) => update(s.id, { probability: v[0] })} max={100} step={5} disabled={!!s.locked} className="flex-1" />
                  <span className="w-12 text-right text-sm font-medium">{s.probability}%</span>
                </div>
              </div>
              <Button variant="ghost" size="icon" disabled={!!s.locked} onClick={() => remove(s.id)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button variant="outline" onClick={addStage} className="w-full"><Plus className="mr-1 h-4 w-4" /> Add Stage</Button>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push("/crm/deals")}>Cancel</Button>
        <Button className="bg-gradient-primary text-primary-foreground" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Pipeline"}</Button>
      </div>
    </div>
  );
}
