"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Copy, Trash2, AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";

// Mock details (original data fallback)
const MOCK_DEALS = [
  { id: "d1", name: "Enterprise Expansion", contact: "John Doe", value: 12000, closeDate: "2026-12-31", probability: 75, stage: "negotiation" },
  { id: "d2", name: "SaaS Subscription Pack", contact: "Sarah Connor", value: 4500, closeDate: "2026-09-30", probability: 50, stage: "qualified" },
];

const STAGES = [
  { key: "prospect", label: "New Lead" },
  { key: "qualified", label: "Qualified" },
  { key: "proposal", label: "Proposal" },
  { key: "negotiation", label: "Negotiation" },
  { key: "won", label: "Won ✅" },
  { key: "lost", label: "Lost ❌" },
];

const HISTORY = [
  { date: "Jun 28, 2026", event: "Deal moved to Negotiation", actor: "Alex Rivera" },
  { date: "Jun 22, 2026", event: "Probability updated 50% → 75%", actor: "Alex Rivera" },
  { date: "Jun 15, 2026", event: "Proposal sent via email", actor: "System" },
  { date: "Jun 08, 2026", event: "Deal moved to Qualified", actor: "Sarah Chen" },
  { date: "Jun 01, 2026", event: "Deal created", actor: "Alex Rivera" },
];

export default function EditDealPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const original = useMemo(() => MOCK_DEALS.find((d) => d.id === id) || MOCK_DEALS[0], [id]);

  const [form, setForm] = useState({
    name: original.name,
    contact: original.contact,
    value: original.value,
    closeDate: original.closeDate,
    probability: original.probability,
    stage: original.stage,
    pipeline: "Main Pipeline",
    source: "Q1 SaaS founders",
    channel: "LinkedIn",
    notes: "",
  });
  
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<null | "won" | "lost">(null);
  const [outcomeReason, setOutcomeReason] = useState("");
  const [outcomeNotes, setOutcomeNotes] = useState("");

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/crm/deals/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Deal updated successfully");
      } else {
        toast.error(data.error || "Failed to update deal");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  async function deleteDeal() {
    toast.success("Deal deleted");
    router.push("/crm/deals");
  }

  function confirmOutcome() {
    if (!outcomeReason) return;
    setForm((p) => ({ ...p, stage: outcome! }));
    toast.success(`Deal marked as ${outcome}`);
    setOutcome(null);
    setOutcomeReason("");
    setOutcomeNotes("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Deal"
        description={`Editing: ${original.name}`}
        actions={
          <>
            <Button variant="outline" onClick={() => toast.success("Deal duplicated")}><Copy className="mr-1 h-4 w-4" /> Duplicate</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10"><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this deal?</AlertDialogTitle>
                  <AlertDialogDescription>This action cannot be undone. "{original.name}" will be permanently removed.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={deleteDeal} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        }
      />

      {/* Stage bar */}
      <Card className="border-border/60">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap gap-1">
            {STAGES.map((s, idx) => {
              const active = form.stage === s.key;
              const isOutcome = s.key === "won" || s.key === "lost";
              return (
                <button
                  key={s.key}
                  onClick={() => {
                    if (isOutcome) setOutcome(s.key as "won" | "lost");
                    else setForm((p) => ({ ...p, stage: s.key }));
                  }}
                  className={cn(
                    "relative flex-1 min-w-[100px] rounded-md border px-3 py-2 text-xs font-medium transition-all duration-200",
                    active
                      ? s.key === "won" ? "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : s.key === "lost" ? "border-red-500 bg-red-500/15 text-red-600 dark:text-red-400"
                        : "border-primary bg-gradient-primary text-primary-foreground"
                      : "border-border/60 bg-card hover:border-primary/40",
                  )}
                >
                  <span className="mr-1 text-muted-foreground/70">{idx + 1}.</span>{s.label}
                </button>
              );
            })}
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs"><span className="text-muted-foreground">Probability</span><span className="font-medium">{form.probability}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className={cn("h-full transition-all duration-200", form.probability >= 70 ? "bg-emerald-500" : form.probability >= 40 ? "bg-amber-500" : "bg-gradient-primary")} style={{ width: `${form.probability}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Overview</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>Deal Name</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /></div>
          <div className="space-y-1.5"><Label>Primary Contact</Label><Input value={form.contact} onChange={(e) => setForm((p) => ({ ...p, contact: e.target.value }))} /></div>
          <div className="space-y-1.5"><Label>Close Date</Label><Input value={form.closeDate} onChange={(e) => setForm((p) => ({ ...p, closeDate: e.target.value }))} /></div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Value ($)</Label><Input type="number" value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: +e.target.value }))} /></div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between"><Label>Probability</Label><span className="text-sm font-medium">{form.probability}%</span></div>
            <Slider value={[form.probability]} onValueChange={(v) => setForm((p) => ({ ...p, probability: v[0] }))} max={100} step={5} />
          </div>
          <div className="space-y-1.5">
            <Label>Pipeline</Label>
            <Select value={form.pipeline} onValueChange={(v) => setForm((p) => ({ ...p, pipeline: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Main Pipeline">Main Pipeline</SelectItem><SelectItem value="Enterprise">Enterprise</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Notes</Label><Textarea rows={3} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} /></div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Attribution</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Source Campaign</Label>
            <Select value={form.source} onValueChange={(v) => setForm((p) => ({ ...p, source: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Q1 SaaS founders">Q1 SaaS founders</SelectItem>
                <SelectItem value="Cold outbound — marketing">Cold outbound — marketing</SelectItem>
                <SelectItem value="VC partners — intro">VC partners — intro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Channel</Label>
            <Select value={form.channel} onValueChange={(v) => setForm((p) => ({ ...p, channel: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="LinkedIn">LinkedIn</SelectItem><SelectItem value="Email">Email</SelectItem></SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Deal History</CardTitle></CardHeader>
        <CardContent>
          <ol className="space-y-4">
            {HISTORY.map((h, i) => (
              <li key={i} className="relative flex gap-3 pl-2">
                <div className="absolute left-[3px] top-2 h-2 w-2 rounded-full bg-gradient-primary" />
                {i < HISTORY.length - 1 && <div className="absolute left-[7px] top-4 h-full w-px bg-border/60" />}
                <div className="ml-5 flex-1 pb-1">
                  <div className="text-sm font-medium">{h.event}</div>
                  <div className="text-xs text-muted-foreground">{h.date} · {h.actor}</div>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10 mr-auto"><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Delete this deal?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={deleteDeal} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button variant="outline" onClick={() => router.push("/crm/deals")}>Cancel</Button>
        <Button className="bg-gradient-primary text-primary-foreground" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Changes"}</Button>
      </div>

      {/* Outcome modal */}
      <Dialog open={!!outcome} onOpenChange={(o) => { if (!o) { setOutcome(null); setOutcomeReason(""); setOutcomeNotes(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{outcome === "won" ? "Mark as Won ✅" : "Mark as Lost ❌"}</DialogTitle>
            <DialogDescription>{original.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Reason <span className="text-destructive">*</span></Label>
              <Select value={outcomeReason} onValueChange={setOutcomeReason}>
                <SelectTrigger><SelectValue placeholder="Select a reason" /></SelectTrigger>
                <SelectContent>
                  {(outcome === "won" ? ["Closed deal", "Signed contract", "Referral"] : ["No budget", "Chose competitor", "No response"]).map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Notes</Label><Textarea rows={3} value={outcomeNotes} onChange={(e) => setOutcomeNotes(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setOutcome(null); setOutcomeReason(""); }}>Cancel</Button>
            <Button disabled={!outcomeReason} onClick={confirmOutcome} className={cn(outcome === "won" ? "bg-emerald-500 text-white hover:bg-emerald-600" : "bg-red-500 text-white hover:bg-red-600")}><Check className="mr-1 h-4 w-4" /> Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
