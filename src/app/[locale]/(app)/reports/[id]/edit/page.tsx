"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Copy, Trash2, Download, Eye, Clock, Play, AlertCircle, X } from "lucide-react";

const MOCK_REPORTS = [
  { id: "r1", name: "Weekly Outreach Performance", type: "campaign", schedule: "weekly", lastRun: "Jun 28, 2026", nextRun: "Jul 05, 2026", recipients: ["alex@reachvo.com", "ops@reachvo.com"] },
  { id: "r2", name: "Pipeline Forecast", type: "pipeline", schedule: "monthly", lastRun: "Jun 01, 2026", nextRun: "Jul 01, 2026", recipients: ["alex@reachvo.com"] },
];

const HISTORY = [
  { date: "Jun 28, 2026", status: "completed" as const },
  { date: "Jun 21, 2026", status: "completed" as const },
  { date: "Jun 14, 2026", status: "failed" as const },
  { date: "Jun 07, 2026", status: "completed" as const },
];

export default function EditReportPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const report = useMemo(() => MOCK_REPORTS.find((r) => r.id === id) || MOCK_REPORTS[0], [id]);

  const [name, setName] = useState(report.name);
  const [schedule, setSchedule] = useState(report.schedule);
  const [recipients, setRecipients] = useState<string[]>(report.recipients);
  const [emailInput, setEmailInput] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, schedule, recipients }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Report settings saved");
      } else {
        toast.error(data.error || "Failed to update report settings");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  function runNow() {
    toast.success("Report queued");
  }

  function del() {
    toast.success("Report deleted");
    router.push("/reports");
  }

  function addEmail() {
    const v = emailInput.trim();
    if (!v || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { 
      toast.error("Invalid email"); 
      return; 
    }
    if (recipients.length >= 10) { 
      toast.error("Max 10 recipients"); 
      return; 
    }
    if (recipients.includes(v)) return;
    setRecipients((p) => [...p, v]); 
    setEmailInput("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Report"
        description={`Editing: ${report.name}`}
        actions={
          <>
            <Badge variant="outline">{report.type}</Badge>
            <Button variant="outline" onClick={() => toast.success("Report duplicated")}><Copy className="mr-1 h-4 w-4" /> Duplicate</Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10"><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader><AlertDialogTitle>Delete this report?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={del} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        }
      />

      <Card className="border-border/60"><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-6 text-sm">
          <div><div className="text-xs text-muted-foreground">Last generated</div><div className="font-medium">{report.lastRun}</div></div>
          <div><div className="text-xs text-muted-foreground">Next run</div><div className="font-medium">{report.nextRun}</div></div>
        </div>
        <Button variant="outline"><Download className="mr-1 h-4 w-4" /> Download Last Report</Button>
      </CardContent></Card>

      <Tabs defaultValue="settings">
        <TabsList><TabsTrigger value="settings">Settings</TabsTrigger><TabsTrigger value="history">Run History</TabsTrigger><TabsTrigger value="recipients">Recipients</TabsTrigger></TabsList>

        <TabsContent value="settings" className="space-y-4 pt-4">
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">General</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Report Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Schedule</Label>
              <Select value={schedule} onValueChange={setSchedule}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["once","weekly","monthly","quarterly"].map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </CardContent></Card>
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Exports</CardTitle></CardHeader><CardContent>
            <div className="flex flex-wrap gap-3">{["PDF","CSV","Excel","Email"].map((f) => <Label key={f} className="flex items-center gap-2 text-sm"><Checkbox defaultChecked={f === "PDF"} />{f}</Label>)}</div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="history" className="pt-4">
          <Card className="border-border/60"><CardContent className="p-0">
            {HISTORY.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <Clock className="h-8 w-8" />No runs yet
              </div>
            ) : (
              <Table>
                <TableHeader><TableRow><TableHead>Run Date</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                <TableBody>
                  {HISTORY.map((h, i) => (
                    <TableRow key={i}>
                      <TableCell>{h.date}</TableCell>
                      <TableCell><Badge variant="outline" className={h.status === "completed" ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400" : "border-red-500/40 text-red-600 dark:text-red-400"}>{h.status}</Badge></TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button variant="ghost" size="sm"><Eye className="mr-1 h-3.5 w-3.5" /> Preview</Button>
                        <Button variant="ghost" size="sm"><Download className="mr-1 h-3.5 w-3.5" /> Download</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="recipients" className="pt-4">
          <Card className="border-border/60"><CardHeader><CardTitle className="text-base">Email Recipients</CardTitle></CardHeader><CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input value={emailInput} onChange={(e) => setEmailInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addEmail(); } }} placeholder="user@company.com" />
              <Button onClick={addEmail} className="bg-gradient-primary text-primary-foreground">Add</Button>
            </div>
            <p className="text-xs text-muted-foreground">{recipients.length} of 10 recipients</p>
            <div className="space-y-1.5">
              {recipients.map((e) => (
                <div key={e} className="flex items-center justify-between rounded-md border border-border/60 p-2.5 text-sm">
                  <span>{e}</span>
                  <Button variant="ghost" size="icon" onClick={() => setRecipients((p) => p.filter((x) => x !== e))}><X className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap justify-end gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10 mr-auto"><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Delete this report?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={del} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button variant="outline" onClick={() => router.push("/reports")}>Cancel</Button>
        <Button className="bg-gradient-primary text-primary-foreground" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save Changes"}</Button>
        <Button variant="outline" onClick={runNow}><Play className="mr-1 h-4 w-4" /> Run Now</Button>
      </div>
    </div>
  );
}
