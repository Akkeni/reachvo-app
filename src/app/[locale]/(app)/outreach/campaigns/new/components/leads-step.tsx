"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Upload,
  Plus,
  Users,
  Trash2,
  Search,
  Contact,
  Calendar,
  MessageSquarePlus,
  Network,
  X,
  ChevronLeft,
  ChevronRight,
  Link2,
} from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type Lead = { id: string; name: string; title: string; company: string; email?: string };

const SAMPLE_LEADS: Lead[] = [
  { id: "l1", name: "Priya Sharma", title: "Head of Growth", company: "Nimbus AI", email: "priya@nimbus.ai" },
  { id: "l2", name: "Marcus Chen", title: "Founder", company: "Loomly", email: "marcus@loomly.io" },
  { id: "l3", name: "Sofia Reyes", title: "VP Marketing", company: "Beacon", email: "sofia@beacon.co" },
  { id: "l4", name: "Daniel Park", title: "Demand Gen Lead", company: "Atlas", email: "daniel@atlas.com" },
  { id: "l5", name: "Aisha Khan", title: "Co-founder", company: "Pivotly", email: "aisha@pivotly.app" },
  { id: "l6", name: "Tom Bradley", title: "CMO", company: "Norther", email: "tom@norther.io" },
];

const SUPPRESSION_LIST = ["daniel@atlas.com", "tom@norther.io", "spam-domain.com"];

const LEAD_SOURCES = [
  { id: "search", label: "Basic LinkedIn Search", desc: "Add profiles from a LinkedIn URL", icon: Linkedin, badge: null },
  { id: "sales_nav", label: "Sales Navigator Search", desc: "Transfer profiles from Sales Navigator", icon: Search, badge: null },
  { id: "recruiter", label: "LinkedIn Recruiter", desc: "Add from LinkedIn Recruiter searches", icon: Contact, badge: null },
  { id: "event", label: "LinkedIn Event Members", desc: "Members of an event you're attending", icon: Calendar, badge: null },
  { id: "post", label: "LinkedIn Post Engagers", desc: "People who liked or commented on a post", icon: MessageSquarePlus, badge: "New" },
  { id: "network", label: "My Network", desc: "Transfer first-level connections", icon: Network, badge: null },
  { id: "group", label: "LinkedIn Group Members", desc: "Members of a group you're part of", icon: Users, badge: "Soon" },
  { id: "urls", label: "Paste profile URLs", desc: "Paste LinkedIn profile URLs", icon: Link2, badge: null },
  { id: "csv", label: "Upload CSV file", desc: "Add prospects from a CSV file", icon: Upload, badge: null },
] as const;

export function LeadsStep({ leads, setLeads, openSource }: { leads: Lead[]; setLeads: (v: Lead[] | ((prev: Lead[]) => Lead[])) => void; openSource: () => void }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Prospects</h2>
          <p className="text-sm text-muted-foreground">Add the people you want this campaign to reach.</p>
        </div>
        <Button className="bg-gradient-primary text-primary-foreground" onClick={openSource}>
          <Plus className="mr-1 h-4 w-4" /> Add leads
        </Button>
      </div>

      {leads.length === 0 ? (
        <div className="grid place-items-center rounded-xl border border-dashed border-border/70 bg-muted/20 py-16 text-center">
          <Users className="h-10 w-10 text-muted-foreground" />
          <h3 className="mt-3 text-base font-semibold">No prospects yet</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Choose a source — a LinkedIn search, post engagers, CSV upload, or paste profile URLs.
          </p>
          <Button className="mt-4" onClick={openSource}>Choose a source</Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border/60">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground">
            <span>{leads.length} prospects</span>
            <Button variant="ghost" size="sm" onClick={() => setLeads([])}>Clear all</Button>
          </div>
          <ul className="divide-y divide-border/60 max-h-80 overflow-y-auto">
            {leads.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{l.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {l.title} · {l.company} · {l.email}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Remove"
                  onClick={() => setLeads((prev) => prev.filter((x) => x.id !== l.id))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function LeadSourceDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  step: 1 | 2;
  setStep: (v: 1 | 2) => void;
  pickedSource: string;
  setPickedSource: (v: string) => void;
  sourceUrl: string;
  setSourceUrl: (v: string) => void;
  maxProfiles: "max" | "custom";
  setMaxProfiles: (v: "max" | "custom") => void;
  customCount: number;
  setCustomCount: (v: number) => void;
  onComplete: (count: number) => void;
  onCSVImport: (leads: Lead[]) => void;
}) {
  const totalSteps = 2;
  const stepNum = props.step;
  const picked = LEAD_SOURCES.find((s) => s.id === props.pickedSource);

  // States for CSV parsing & column mapping
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [nameCol, setNameCol] = useState<string>("");
  const [firstNameCol, setFirstNameCol] = useState<string>("");
  const [lastNameCol, setLastNameCol] = useState<string>("");
  const [emailCol, setEmailCol] = useState<string>("");
  const [companyCol, setCompanyCol] = useState<string>("");
  const [titleCol, setTitleCol] = useState<string>("");

  useEffect(() => {
    if (!props.open) {
      const timer = setTimeout(() => {
        setCsvHeaders([]);
        setCsvRows([]);
        setNameCol("");
        setFirstNameCol("");
        setLastNameCol("");
        setEmailCol("");
        setCompanyCol("");
        setTitleCol("");
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [props.open]);

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim().replace(/^["']|["']$/g, ''));
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim().replace(/^["']|["']$/g, ''));
    return result;
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        try {
          const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
          if (lines.length < 2) {
            toast.error("CSV file is empty or missing headers.");
            return;
          }
          const headers = parseCSVLine(lines[0]);
          const rows = lines.slice(1).map((line) => parseCSVLine(line));

          setCsvHeaders(headers);
          setCsvRows(rows);
          
          // Auto detect fields
          headers.forEach((h) => {
            const lh = h.toLowerCase().trim();
            if (lh === "name" || lh === "full name" || lh === "fullname") {
              setNameCol(h);
            } else if (lh.includes("first name") || lh === "firstname" || lh === "first_name") {
              setFirstNameCol(h);
            } else if (lh.includes("last name") || lh === "lastname" || lh === "last_name") {
              setLastNameCol(h);
            } else if (lh.includes("email") || lh.includes("mail")) {
              setEmailCol(h);
            } else if (lh.includes("company") || lh.includes("organization") || lh.includes("workplace") || lh === "employer") {
              setCompanyCol(h);
            } else if (lh.includes("title") || lh.includes("role") || lh.includes("position") || lh.includes("headline")) {
              setTitleCol(h);
            }
          });
        } catch (err) {
          toast.error("Failed to parse CSV file.");
        }
      };
      reader.readAsText(file);
    }
  };

  const handleImportMappedCSV = () => {
    const nameToMap = nameCol && nameCol !== "none" ? nameCol : "";
    const firstToMap = firstNameCol && firstNameCol !== "none" ? firstNameCol : "";
    const lastToMap = lastNameCol && lastNameCol !== "none" ? lastNameCol : "";
    const emailToMap = emailCol && emailCol !== "none" ? emailCol : "";
    const companyToMap = companyCol && companyCol !== "none" ? companyCol : "";
    const titleToMap = titleCol && titleCol !== "none" ? titleCol : "";

    if (!nameToMap && (!firstToMap || !lastToMap)) {
      toast.error("Please map either a single 'Name' column, or both 'First Name' and 'Last Name' columns.");
      return;
    }

    const nameIdx = csvHeaders.indexOf(nameToMap);
    const firstNameIdx = csvHeaders.indexOf(firstToMap);
    const lastNameIdx = csvHeaders.indexOf(lastToMap);
    const emailIdx = csvHeaders.indexOf(emailToMap);
    const companyIdx = csvHeaders.indexOf(companyToMap);
    const titleIdx = csvHeaders.indexOf(titleToMap);

    const parsedLeads: Lead[] = [];
    csvRows.forEach((row, i) => {
      let resolvedName = "";
      if (nameIdx !== -1 && row[nameIdx]) {
        resolvedName = row[nameIdx];
      } else {
        const first = firstNameIdx !== -1 ? row[firstNameIdx] || "" : "";
        const last = lastNameIdx !== -1 ? row[lastNameIdx] || "" : "";
        resolvedName = `${first} ${last}`.trim();
      }

      if (!resolvedName) return;

      parsedLeads.push({
        id: `csv-${Date.now()}-${i}`,
        name: resolvedName,
        email: emailIdx !== -1 ? row[emailIdx] || undefined : undefined,
        company: companyIdx !== -1 ? row[companyIdx] || "Unknown" : "Unknown",
        title: titleIdx !== -1 ? row[titleIdx] || "Prospect" : "Prospect",
      });
    });

    if (parsedLeads.length === 0) {
      toast.error("No valid leads found in CSV.");
      return;
    }

    props.onCSVImport(parsedLeads);
  };

  const downloadSampleCSV = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "First Name,Last Name,Linkedin Url,Work Email,Company,Title,Location\n"
      + "John,Doe,https://linkedin.com/in/johndoe,john@example.com,TechCorp,Senior Developer,\"New York, NY\"\n"
      + "Jane,Smith,https://linkedin.com/in/janesmith,jane@example.com,MarketPros,Marketing Manager,\"San Francisco, CA\"";
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "reachvo_leads_sample.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            <span>Create a list of leads</span>
            <span>•</span>
            <span>Step {stepNum} / {totalSteps}</span>
          </div>
          <div className="mt-2 flex gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span key={i} className={cn("h-0.5 flex-1 rounded-full", i < stepNum ? "bg-primary" : "bg-border")} />
            ))}
          </div>
          <DialogTitle className="mt-3">
            {stepNum === 1 ? "How would you like to add leads?" : picked?.label}
          </DialogTitle>
          <DialogDescription>
            {stepNum === 1 ? "Pick the source you want to import prospects from." : "Connect your source and we'll import the matching profiles."}
          </DialogDescription>
        </DialogHeader>

        {stepNum === 1 && (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {LEAD_SOURCES.map((s) => {
              const active = props.pickedSource === s.id;
              const disabled = s.badge === "Soon";
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => props.setPickedSource(s.id)}
                  className={cn(
                     "group relative rounded-xl border border-border/60 bg-card p-4 text-left transition-colors",
                     "hover:border-primary/40",
                     active && "border-primary/70 ring-1 ring-primary/40",
                     disabled && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {s.badge && (
                    <span
                      className={cn(
                        "absolute right-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                        s.badge === "Soon" ? "bg-muted text-muted-foreground" : "bg-primary bg-opacity-20 text-primary"
                      )}
                    >
                      {s.badge}
                    </span>
                  )}
                  <s.icon className={cn("h-5 w-5", active ? "text-primary" : "text-muted-foreground")} />
                  <div className={cn("mt-3 text-sm font-semibold", active && "text-primary")}>{s.label}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{s.desc}</div>
                </button>
              );
            })}
          </div>
        )}

        {stepNum === 2 && (
          <div className="space-y-5">
            {props.pickedSource === "csv" ? (
              csvHeaders.length > 0 ? (
                /* CSV Mapping View */
                <div className="space-y-4">
                  <div className="rounded-lg bg-muted/40 p-4 border border-border/60">
                    <h3 className="text-sm font-semibold text-foreground">Map columns from CSV</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">We found {csvRows.length} prospects in your file. Match the columns to Reachvo fields.</p>
                  </div>
                  
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Full Name Column</Label>
                      <Select value={nameCol || "none"} onValueChange={setNameCol}>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Don&apos;t Map --</SelectItem>
                          {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Email Column (required)</Label>
                      <Select value={emailCol || "none"} onValueChange={setEmailCol}>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Don&apos;t Map --</SelectItem>
                          {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">First Name (if separate)</Label>
                      <Select value={firstNameCol || "none"} onValueChange={setFirstNameCol} disabled={!!(nameCol && nameCol !== "none")}>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Don&apos;t Map --</SelectItem>
                          {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Last Name (if separate)</Label>
                      <Select value={lastNameCol || "none"} onValueChange={setLastNameCol} disabled={!!(nameCol && nameCol !== "none")}>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Don&apos;t Map --</SelectItem>
                          {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Company Column</Label>
                      <Select value={companyCol || "none"} onValueChange={setCompanyCol}>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Don&apos;t Map --</SelectItem>
                          {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Title Column</Label>
                      <Select value={titleCol || "none"} onValueChange={setTitleCol}>
                        <SelectTrigger className="text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Don&apos;t Map --</SelectItem>
                          {csvHeaders.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end mt-4">
                    <Button variant="ghost" size="sm" onClick={() => { setCsvHeaders([]); setCsvRows([]); }}>Cancel mapping</Button>
                    <Button className="bg-gradient-primary text-primary-foreground" size="sm" onClick={handleImportMappedCSV}>Import prospects</Button>
                  </div>
                </div>
              ) : (
                /* CSV Upload Dropzone View */
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button variant="link" className="p-0 h-auto text-xs text-primary font-semibold" onClick={downloadSampleCSV}>
                      Download sample CSV
                    </Button>
                  </div>
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-border/70 rounded-xl p-8 bg-muted/10 text-center">
                    <Upload className="h-10 w-10 text-muted-foreground mb-3" />
                    <label htmlFor="csv-file-upload" className="cursor-pointer bg-gradient-primary text-primary-foreground rounded-md px-4 py-2 text-xs font-semibold hover:opacity-90 flex items-center gap-1.5 transition-opacity">
                      Select CSV File
                    </label>
                    <input
                      id="csv-file-upload"
                      type="file"
                      accept=".csv"
                      onChange={handleCSVUpload}
                      className="hidden"
                    />
                    <p className="mt-3 text-xs text-muted-foreground">Standard headers: Name, Email, Company, Title. Upload any CSV structure to map it.</p>
                  </div>
                </div>
              )
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Paste source URL / Config path</Label>
                  <Input
                    placeholder="https://www.linkedin.com/search/results/people/?..."
                    value={props.sourceUrl}
                    onChange={(e) => props.setSourceUrl(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-4 py-3">
                  <span className="text-sm text-muted-foreground">LinkedIn profiles found</span>
                  <span className="text-base font-semibold">1,000+</span>
                </div>
                <div className="space-y-3">
                  <Label>How many profiles? <span className="text-muted-foreground">(max 1,000)</span></Label>
                  <RadioGroup
                    value={props.maxProfiles}
                    onValueChange={(v) => props.setMaxProfiles(v as "max" | "custom")}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    <label className={cn("flex items-center gap-2 rounded-lg border border-border/60 p-3 cursor-pointer", props.maxProfiles === "max" && "border-primary/60")}>
                      <RadioGroupItem value="max" id="max" />
                      <span className="text-sm font-medium">Add maximum profiles</span>
                    </label>
                    <label className={cn("flex items-center gap-2 rounded-lg border border-border/60 p-3 cursor-pointer", props.maxProfiles === "custom" && "border-primary/60")}>
                      <RadioGroupItem value="custom" id="custom" />
                      <span className="text-sm font-medium">Custom</span>
                      <Input
                        type="number"
                        min={1}
                        max={1000}
                        value={props.customCount}
                        onChange={(e) => props.setCustomCount(Number(e.target.value))}
                        className="ml-auto h-8 w-24"
                        disabled={props.maxProfiles !== "custom"}
                      />
                    </label>
                  </RadioGroup>
                </div>
              </>
            )}
          </div>
        )}

        <div className="mt-2 flex items-center justify-between">
          <div>
            {stepNum === 2 && (
              <Button variant="outline" onClick={() => props.setStep(1)}>
                <ChevronLeft className="mr-1 h-4 w-4" /> Back
              </Button>
            )}
          </div>
          {(stepNum === 1 || (props.pickedSource !== "csv" && props.pickedSource !== "csv")) && (
            <Button
              className="bg-gradient-primary text-primary-foreground"
              disabled={stepNum === 1 ? !props.pickedSource : !props.sourceUrl}
              onClick={() => {
                if (stepNum === 1) props.setStep(2);
                else {
                  const count = props.maxProfiles === "max" ? 24 : Math.min(props.customCount, 24);
                  props.onComplete(count);
                }
              }}
            >
              {stepNum === 1 ? "Next" : "Import prospects"} <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function importSampleLeads(count: number, setLeads: (v: Lead[] | ((prev: Lead[]) => Lead[])) => void) {
  const pool = SAMPLE_LEADS;
  const addedLeads: Lead[] = [];
  let suppressedCount = 0;

  for (let i = 0; i < count; i++) {
    const base = pool[i % pool.length];
    const leadEmail = base.email || "";
    const leadDomain = leadEmail.split("@")[1] || "";
    
    // Compliance check: Cross-reference lead email/domain with Suppression List
    const isSuppressed = SUPPRESSION_LIST.includes(leadEmail) || SUPPRESSION_LIST.includes(leadDomain);
    
    if (isSuppressed) {
      suppressedCount++;
    } else {
      addedLeads.push({
        ...base,
        id: `${base.id}-${Date.now()}-${i}`,
      });
    }
  }

  if (suppressedCount > 0) {
    toast.warning(`Filtered out ${suppressedCount} leads present in suppression list (opted-out)`);
  }

  setLeads((prev) => [...prev, ...addedLeads]);
}
