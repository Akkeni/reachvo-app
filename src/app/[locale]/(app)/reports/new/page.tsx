"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { BarChart3, TrendingUp, Users, Mail, DollarSign, Table2, LayoutDashboard, PanelTop, Calendar as CalIcon, Check, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { cn } from "@/lib/utils";

const TYPES = [
  { id: "campaign", label: "Campaign Performance", icon: BarChart3, metrics: ["Sends", "Opens", "Replies", "Reply Rate", "Bounce Rate", "Click Rate", "Meetings", "Revenue Influenced"] },
  { id: "pipeline", label: "Deal Pipeline", icon: TrendingUp, metrics: ["Deal Count", "Total Value", "Avg Deal Size", "Win Rate", "Cycle Length", "Stage Drop-off"] },
  { id: "contacts", label: "Contact Analytics", icon: Users, metrics: ["New Contacts", "Lead Score Avg", "Source Mix", "Active Contacts", "Engaged Contacts"] },
  { id: "email", label: "Email Deliverability", icon: Mail, metrics: ["Inbox Placement", "Spam Rate", "Bounce Rate", "Reputation Score", "Domain Health"] },
  { id: "linkedin", label: "LinkedIn Engagement", icon: Linkedin, metrics: ["Profile Views", "Connections", "Post Impressions", "Reactions", "Comments", "Follower Growth"] },
  { id: "revenue", label: "Revenue Forecast", icon: DollarSign, metrics: ["Forecast Total", "Weighted Pipeline", "Closed Won", "At Risk", "Quota Attainment"] },
];

const STEPS = ["Type", "Fields", "Filters", "Visualization", "Schedule"];

export default function NewReportPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [type, setType] = useState("campaign");
  const [fields, setFields] = useState<string[]>([]);
  const [from, setFrom] = useState<Date | undefined>();
  const [to, setTo] = useState<Date | undefined>();
  const [channels, setChannels] = useState({ email: true, linkedin: true });
  const [statuses, setStatuses] = useState<string[]>([]);
  const [team, setTeam] = useState("");
  const [segment, setSegment] = useState("");
  const [viz, setViz] = useState("table");
  const [chartType, setChartType] = useState("bar");
  const [name, setName] = useState("");
  const [schedule, setSchedule] = useState("once");
  const [exports, setExports] = useState({ pdf: true, csv: false, excel: false, email: false });
  const [emails, setEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activeType = TYPES.find((t) => t.id === type)!;
  const allSelected = fields.length === activeType.metrics.length;

  function next() { 
    if (step === 1 && fields.length === 0) { 
      toast.error("Select at least one field"); 
      return; 
    } 
    setStep((s) => Math.min(4, s + 1)); 
  }
  
  function prev() { 
    setStep((s) => Math.max(0, s - 1)); 
  }

  function parseEmails() {
    const v = emailInput.trim();
    if (!v) return;
    const parts = v.split(/[,\s\n]+/).filter(Boolean);
    setEmails((p) => Array.from(new Set([...p, ...parts])));
    setEmailInput("");
  }

  async function generate() {
    if (!name.trim()) { 
      toast.error("Report name is required"); 
      return; 
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type, fields, from, to, channels, statuses, team, segment, viz, chartType, schedule, exports, emails }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Report queued!");
        router.push("/reports");
      } else {
        toast.error(data.error || "Failed to generate report");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate report");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveDraft() {
    if (!name.trim()) { 
      toast.error("Report name is required"); 
      return; 
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type, fields, from, to, channels, statuses, team, segment, viz, chartType, schedule, exports, emails, isDraft: true }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Draft saved");
        router.push("/reports");
      } else {
        toast.error(data.error || "Failed to save draft");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to save draft");
    } finally {
      setSubmitting(false);
    }
  }

  function quick(days: number) {
    const t = new Date();
    const f = new Date(); 
    f.setDate(f.getDate() - days);
    setFrom(f); 
    setTo(t);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Create Report" description="Build a custom report in 5 steps" />

      {/* Step indicator */}
      <div className="flex flex-wrap items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200",
              i === step ? "bg-gradient-primary text-primary-foreground" : i < step ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground")}>
              <span>{i + 1}.</span> {s} {i < step && <Check className="h-3 w-3" />}
            </div>
            {i < STEPS.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
          </div>
        ))}
      </div>

      {step === 0 && (
        <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Choose Report Type</CardTitle></CardHeader><CardContent>
          <RadioGroup value={type} onValueChange={(v) => { setType(v); setFields([]); }} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <Label key={t.id} htmlFor={t.id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-all duration-200", type === t.id ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40")}>
                  <RadioGroupItem value={t.id} id={t.id} className="mt-1" />
                  <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-primary text-primary-foreground"><Icon className="h-4 w-4" /></div>
                  <div className="flex-1"><div className="text-sm font-medium">{t.label}</div><div className="text-xs text-muted-foreground">{t.metrics.length} metrics available</div></div>
                </Label>
              );
            })}
          </RadioGroup>
        </CardContent></Card>
      )}

      {step === 1 && (
        <Card className="border-border/60">
          <CardHeader><div className="flex items-center justify-between"><CardTitle className="text-base">Select Fields</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setFields(allSelected ? [] : activeType.metrics)}>{allSelected ? "Clear" : "Select All"}</Button>
          </div></CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-3">
              {activeType.metrics.map((m) => (
                <Label key={m} className="flex cursor-pointer items-center gap-2 rounded-md border border-border/60 p-3 hover:border-primary/40 transition-all duration-200">
                  <Checkbox checked={fields.includes(m)} onCheckedChange={(c) => setFields((p) => c ? [...p, m] : p.filter((x) => x !== m))} />
                  <span className="text-sm">{m}</span>
                </Label>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{fields.length} of {activeType.metrics.length} selected · minimum 1 required</p>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Filters</CardTitle></CardHeader><CardContent className="space-y-5">
          <div>
            <Label className="mb-2 block">Date Range</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Popover><PopoverTrigger asChild>
                <Button variant="outline" className="justify-start"><CalIcon className="mr-2 h-4 w-4" /> {from ? from.toLocaleDateString() : "From"}</Button>
              </PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={from} onSelect={setFrom} /></PopoverContent></Popover>
              <Popover><PopoverTrigger asChild>
                <Button variant="outline" className="justify-start"><CalIcon className="mr-2 h-4 w-4" /> {to ? to.toLocaleDateString() : "To"}</Button>
              </PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={to} onSelect={setTo} /></PopoverContent></Popover>
              <div className="flex flex-wrap gap-1.5">
                {[{l:"Last 7 days",d:7},{l:"Last 30 days",d:30},{l:"Last 90 days",d:90},{l:"This Quarter",d:90}].map((p) => (
                  <Button key={p.l} variant="outline" size="sm" onClick={() => quick(p.d)}>{p.l}</Button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-2 block">Channels</Label>
              <div className="flex gap-3">
                <Label className="flex items-center gap-2 text-sm"><Checkbox checked={channels.email} onCheckedChange={(c) => setChannels((p) => ({ ...p, email: !!c }))} /> Email</Label>
                <Label className="flex items-center gap-2 text-sm"><Checkbox checked={channels.linkedin} onCheckedChange={(c) => setChannels((p) => ({ ...p, linkedin: !!c }))} /> LinkedIn</Label>
              </div>
            </div>
            <div>
              <Label className="mb-2 block">Status</Label>
              <div className="flex flex-wrap gap-2">
                {["Active", "Paused", "Completed", "Draft"].map((s) => (
                  <Label key={s} className="flex items-center gap-2 rounded-md border border-border/60 px-2.5 py-1.5 text-sm">
                    <Checkbox checked={statuses.includes(s)} onCheckedChange={(c) => setStatuses((p) => c ? [...p, s] : p.filter((x) => x !== s))} />
                    {s}
                  </Label>
                ))}
              </div>
            </div>
            <div className="space-y-1.5"><Label>Team Member</Label>
              <Select value={team} onValueChange={setTeam}><SelectTrigger><SelectValue placeholder="All members" /></SelectTrigger>
                <SelectContent><SelectItem value="alex">Alex Rivera</SelectItem><SelectItem value="sarah">Sarah Chen</SelectItem><SelectItem value="marcus">Marcus Webb</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Segment</Label>
              <Select value={segment} onValueChange={setSegment}><SelectTrigger><SelectValue placeholder="All segments" /></SelectTrigger>
                <SelectContent><SelectItem value="hot">Hot Leads</SelectItem><SelectItem value="enterprise">Enterprise</SelectItem><SelectItem value="smb">SMB</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
        </CardContent></Card>
      )}

      {step === 3 && (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Visualization</CardTitle></CardHeader><CardContent>
            <RadioGroup value={viz} onValueChange={setViz} className="grid gap-3 sm:grid-cols-2">
              {[{id:"table",l:"Table",I:Table2},{id:"chart",l:"Chart",I:BarChart3},{id:"summary",l:"Summary Cards",I:LayoutDashboard},{id:"dashboard",l:"Dashboard",I:PanelTop}].map(({id,l,I}) => (
                <Label key={id} htmlFor={`v-${id}`} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-all duration-200", viz === id ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40")}>
                  <RadioGroupItem value={id} id={`v-${id}`} />
                  <div className="grid h-9 w-9 place-items-center rounded-md bg-gradient-primary text-primary-foreground"><I className="h-4 w-4" /></div>
                  <span className="text-sm font-medium">{l}</span>
                </Label>
              ))}
            </RadioGroup>
            {viz === "chart" && (
              <div className="mt-4 rounded-lg border border-border/60 p-3">
                <Label className="mb-2 block text-xs uppercase tracking-wide text-muted-foreground">Chart sub-type</Label>
                <RadioGroup value={chartType} onValueChange={setChartType} className="flex gap-3">
                  {["line","bar","pie"].map((c) => (<Label key={c} className="flex items-center gap-2 text-sm capitalize"><RadioGroupItem value={c} />{c}</Label>))}
                </RadioGroup>
              </div>
            )}
          </CardContent></Card>
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Preview</CardTitle></CardHeader><CardContent>
            <div className="grid h-48 place-items-center rounded-lg border border-dashed border-border/60 bg-muted/20 text-center text-xs text-muted-foreground">
              <div><BarChart3 className="mx-auto mb-2 h-8 w-8" />{viz === "chart" ? `${chartType} chart` : viz} preview<br/>{fields.length} fields</div>
            </div>
          </CardContent></Card>
        </div>
      )}

      {step === 4 && (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Schedule & Delivery</CardTitle></CardHeader><CardContent className="space-y-5">
            <div className="space-y-1.5 max-w-md"><Label>Report Name <span className="text-destructive">*</span></Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekly Outreach Performance" /></div>
            <div>
              <Label className="mb-2 block">Schedule</Label>
              <RadioGroup value={schedule} onValueChange={setSchedule} className="flex flex-wrap gap-2">
                {["once","weekly","monthly","quarterly"].map((s) => (
                  <Label key={s} className={cn("flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm capitalize transition-all duration-200", schedule === s ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/40")}>
                    <RadioGroupItem value={s} />{s}
                  </Label>
                ))}
              </RadioGroup>
            </div>
            <div>
              <Label className="mb-2 block">Export Formats</Label>
              <div className="flex flex-wrap gap-3">
                {(["pdf","csv","excel","email"] as const).map((f) => (
                  <Label key={f} className="flex items-center gap-2 text-sm uppercase"><Checkbox checked={exports[f]} onCheckedChange={(c) => setExports((p) => ({ ...p, [f]: !!c }))} />{f}</Label>
                ))}
              </div>
            </div>
            {exports.email && (
              <div className="space-y-2">
                <Label>Email Recipients</Label>
                <Textarea rows={2} value={emailInput} onChange={(e) => setEmailInput(e.target.value)} onBlur={parseEmails} placeholder="user@company.com, another@company.com" />
                {emails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {emails.map((e) => (
                      <Badge key={e} variant="outline" className="gap-1">{e}<button onClick={() => setEmails((p) => p.filter((x) => x !== e))}><X className="h-3 w-3" /></button></Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent></Card>
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Summary</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Type</span><span className="font-medium">{activeType.label}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Fields</span><span className="font-medium">{fields.length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Visualization</span><span className="font-medium capitalize">{viz}{viz === "chart" ? ` · ${chartType}` : ""}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Schedule</span><span className="font-medium capitalize">{schedule}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Exports</span><span className="font-medium">{Object.entries(exports).filter(([_,v]) => v).map(([k]) => k.toUpperCase()).join(", ") || "—"}</span></div>
          </CardContent></Card>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" disabled={step === 0} onClick={prev}><ChevronLeft className="mr-1 h-4 w-4" /> Previous</Button>
        <div className="flex gap-2">
          {step === 4 ? (
            <>
              <Button variant="outline" disabled={submitting} onClick={saveDraft}>Save Draft</Button>
              <Button className="bg-gradient-primary text-primary-foreground" disabled={submitting} onClick={generate}>{submitting ? "Queuing…" : "Generate Now"}</Button>
            </>
          ) : (
            <Button className="bg-gradient-primary text-primary-foreground" onClick={next}>Next <ChevronRight className="ml-1 h-4 w-4" /></Button>
          )}
        </div>
      </div>
    </div>
  );
}
