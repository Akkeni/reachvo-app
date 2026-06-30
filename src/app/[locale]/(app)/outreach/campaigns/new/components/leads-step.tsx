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
  Loader2,
  CheckCircle2,
  HelpCircle,
  Check,
} from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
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

export type Lead = { id: string; name: string; title: string; company: string; email?: string; linkedinUrl?: string };

const extractErrorMessage = (errorObj: any): string => {
  if (!errorObj) return "An unknown error occurred.";
  if (typeof errorObj === "string") return errorObj;
  
  if (errorObj.name === "ZodError" && errorObj.message) {
    try {
      const parsed = JSON.parse(errorObj.message);
      if (Array.isArray(parsed) && parsed[0]?.message) {
        return parsed[0].message;
      }
    } catch {
      // Fall through
    }
    return errorObj.message;
  }
  
  if (errorObj.message) return errorObj.message;
  return JSON.stringify(errorObj);
};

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
  { id: "crm_list", label: "Existing CRM Lists", desc: "Select and import from your CRM lists", icon: Users, badge: null },
  { id: "search_individuals", label: "Search individuals", desc: "Search and select from database contacts", icon: Search, badge: null },
  { id: "search", label: "Basic LinkedIn Search", desc: "Add profiles from a LinkedIn URL", icon: Linkedin, badge: null },
  { id: "sales_nav", label: "Sales Navigator Search", desc: "Transfer profiles from Sales Navigator", icon: Search, badge: null },
  { id: "recruiter", label: "LinkedIn Recruiter", desc: "Add from LinkedIn Recruiter searches", icon: Contact, badge: null },
  { id: "event", label: "LinkedIn Event Members", desc: "Members of an event you're attending", icon: Calendar, badge: null },
  { id: "post", label: "LinkedIn Post Engagers", desc: "People who liked or commented on a post", icon: MessageSquarePlus, badge: null },
  { id: "network", label: "My Network", desc: "Transfer first-level connections", icon: Network, badge: null },
  { id: "group", label: "LinkedIn Group Members", desc: "Members of a group you're part of", icon: Users, badge: null },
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
  step: number;
  setStep: (v: number) => void;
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
  const totalSteps = 4;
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

  // Step 2 simulated URL loading states
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [resultsFetched, setResultsFetched] = useState(false);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Step 3 Filtering Rules State (Image 4)
  const [filters, setFilters] = useState({
    sameLeads: true,
    openProfile: false,
    noPhoto: false,
    connections500: false,
    freeAccount: false,
  });

  // Step 4 List Name State (Image 5)
  const [listName, setListName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mapped/Imported contacts from CSV
  const [importedLeads, setImportedLeads] = useState<Lead[]>([]);

  // CRM Lists State
  const [crmLists, setCrmLists] = useState<{ id: string; name: string; _count: { contacts: number } }[]>([]);
  const [selectedCrmListId, setSelectedCrmListId] = useState<string>("");
  const [loadingCrmLists, setLoadingCrmLists] = useState(false);

  // Search Individuals State
  const [dbContacts, setDbContacts] = useState<Lead[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);

  // load lists when pickedSource === "crm_list" and step === 2
  useEffect(() => {
    if (props.open && props.step === 2 && props.pickedSource === "crm_list") {
      setLoadingCrmLists(true);
      fetch("/api/crm/lists")
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setCrmLists(data.data || []);
            if (data.data && data.data.length > 0) {
              setSelectedCrmListId(data.data[0].id);
            }
          }
        })
        .catch(err => console.error("Error loading CRM lists:", err))
        .finally(() => setLoadingCrmLists(false));
    }
  }, [props.open, props.step, props.pickedSource]);

  // load contacts when pickedSource === "search_individuals" and step === 2
  useEffect(() => {
    if (props.open && props.step === 2 && props.pickedSource === "search_individuals") {
      const query = searchQuery.trim();
      if (!query) {
        setDbContacts([]);
        return;
      }
      setLoadingContacts(true);
      const timer = setTimeout(() => {
        fetch(`/api/crm/contacts?search=${encodeURIComponent(query)}`)
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              const mapped = (data.data || []).map((c: any) => ({
                id: c.id,
                name: c.name,
                title: c.title,
                company: c.company,
                email: c.email,
                linkedinUrl: c.linkedinUrl
              }));
              setDbContacts(mapped);
            }
          })
          .catch(err => console.error("Error loading contacts:", err))
          .finally(() => setLoadingContacts(false));
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [props.open, props.step, props.pickedSource, searchQuery]);

  // When selectedCrmListId changes, fetch the contact count and resolve resultsFetched
  useEffect(() => {
    if (props.pickedSource === "crm_list" && selectedCrmListId) {
      const selected = crmLists.find(l => l.id === selectedCrmListId);
      if (selected) {
        setTotalCount(selected._count.contacts);
        setResultsFetched(true);
      }
    }
  }, [selectedCrmListId, crmLists, props.pickedSource]);

  useEffect(() => {
    if (props.pickedSource === "search_individuals") {
      setTotalCount(selectedContactIds.length);
      setResultsFetched(selectedContactIds.length > 0);
    }
  }, [selectedContactIds, props.pickedSource]);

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
        setIsLoadingResults(false);
        setResultsFetched(false);
        setListName("");
        setImportedLeads([]);
        setCrmLists([]);
        setSelectedCrmListId("");
        setLoadingCrmLists(false);
        setSelectedContactIds([]);
        setSearchQuery("");
        setDbContacts([]);
        setFilters({
          sameLeads: true,
          openProfile: false,
          noPhoto: false,
          connections500: false,
          freeAccount: false,
        });
        setTotalCount(0);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [props.open]);

  const fetchLeadCount = async () => {
    const isUrlRequired = props.pickedSource !== "my_network" && props.pickedSource !== "csv";
    if (isUrlRequired && (!props.sourceUrl || props.sourceUrl.trim().length < 5)) {
      return;
    }

    setIsLoadingResults(true);
    setResultsFetched(false);
    try {
      const res = await fetch("/api/crm/import-leads/count", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_type: props.pickedSource,
          url: isUrlRequired ? props.sourceUrl : null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(extractErrorMessage(data.error || data));
      }
      setTotalCount(data.count || 0);
      setResultsFetched(true);
    } catch (err: any) {
      toast.error(err.message || "Failed to fetch lead count from LinkedIn");
    } finally {
      setIsLoadingResults(false);
    }
  };

  useEffect(() => {
    if (!props.open) return;
    if (props.step !== 2) return;
    if (props.pickedSource === "csv") return;

    const isUrlRequired = props.pickedSource !== "my_network";
    if (isUrlRequired && (!props.sourceUrl || props.sourceUrl.trim().length < 5)) {
      setResultsFetched(false);
      setIsLoadingResults(false);
      return;
    }

    const timer = setTimeout(() => {
      fetchLeadCount();
    }, 800);
    return () => clearTimeout(timer);
  }, [props.sourceUrl, props.pickedSource, props.step, props.open]);

  // Pre-fill list name once results are loaded
  useEffect(() => {
    if (resultsFetched && !listName) {
      const baseName = picked ? picked.label : "Basic LinkedIn Search";
      setListName(`${baseName} List - ${new Date().toLocaleDateString()}`);
    }
  }, [resultsFetched, picked, listName]);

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

    setImportedLeads(parsedLeads);
    setResultsFetched(true);
    // Go to next step in the wizard
    props.setStep(3);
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

  // Helper to generate mock contacts for URL imports
  const generateContactsFromPool = (count: number): Lead[] => {
    const pool = SAMPLE_LEADS;
    const contacts: Lead[] = [];
    for (let i = 0; i < count; i++) {
      const base = pool[i % pool.length];
      contacts.push({
        id: `lead-${Date.now()}-${i}`,
        name: `${base.name}${i >= pool.length ? ` ${Math.floor(i / pool.length) + 1}` : ""}`,
        email: `${base.name.toLowerCase().replace(" ", "")}${i >= pool.length ? Math.floor(i / pool.length) : ""}@example.com`,
        company: base.company,
        title: base.title,
        linkedinUrl: `https://linkedin.com/in/${base.name.toLowerCase().replace(" ", "")}${i >= pool.length ? Math.floor(i / pool.length) : ""}`,
      });
    }
    return contacts;
  };

  // Final step: Save contact list and close modal
  const handleCreateList = async () => {
    if (!listName.trim()) {
      toast.error("Please enter a list name.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (props.pickedSource === "crm_list") {
        const cRes = await fetch(`/api/crm/lists/${selectedCrmListId}/contacts`);
        const cData = await cRes.json();
        if (!cRes.ok || !cData.success) {
          throw new Error(cData.error || "Failed to load CRM contacts");
        }

        const res = await fetch("/api/crm/lists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: listName,
            source: "CRM List",
            sourceUrl: null,
            contacts: cData.data.map((c: any) => ({
              name: `${c.firstName} ${c.lastName || ''}`.trim(),
              email: c.workEmail || null,
              company: c.company || null,
              title: c.title || null,
              linkedinUrl: c.linkedinUrl || null
            }))
          })
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(extractErrorMessage(json.error || json));
        }

        toast.success(`Successfully imported ${json.data.contacts.length} prospects from CRM List.`);
        props.onCSVImport(json.data.contacts);
      } else if (props.pickedSource === "search_individuals") {
        const selectedLeads = dbContacts.filter((c) => selectedContactIds.includes(c.id));
        const res = await fetch("/api/crm/lists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: listName,
            source: "Search Individuals",
            sourceUrl: null,
            contacts: selectedLeads.map(c => ({
              name: c.name,
              email: c.email || null,
              company: c.company || null,
              title: c.title || null,
              linkedinUrl: c.linkedinUrl || null
            }))
          })
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(extractErrorMessage(json.error || json));
        }

        toast.success(`Successfully imported ${json.data.contacts.length} prospects from Search Individuals.`);
        props.onCSVImport(json.data.contacts);
      } else if (props.pickedSource === "csv") {
        // Call API to save CSV mapped contacts in DB
        const res = await fetch("/api/crm/lists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: listName,
            source: picked?.label || "CSV Import",
            sourceUrl: null,
            contacts: importedLeads.map(c => ({
              name: c.name,
              email: c.email || null,
              company: c.company || null,
              title: c.title || null,
              linkedinUrl: c.linkedinUrl || null
            }))
          })
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(extractErrorMessage(json.error || json));
        }

        toast.success(`Successfully created list "${listName}" with ${json.data.contacts.length} prospects.`);
        props.onCSVImport(json.data.contacts);
      } else {
        // Call API to fetch from LinkedIn via Unipile
        const limit = props.maxProfiles === "max" ? totalCount : props.customCount;
        const res = await fetch("/api/crm/import-leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source_type: props.pickedSource,
            url: props.pickedSource !== "my_network" ? props.sourceUrl : null,
            limit,
            new_list_name: listName,
            filters: {
              exclude_in_other_campaigns: filters.sameLeads,
              require_open_profile: filters.openProfile,
              require_photo: filters.noPhoto,
              min_connections_500: filters.connections500,
              require_premium: filters.freeAccount
            }
          })
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(extractErrorMessage(json.error || json));
        }

        toast.success(`Imported ${json.imported} leads, skipped ${json.skipped} (filtered/duplicates).`);
        props.onCSVImport(json.contacts || []);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create contact list");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            <span>Create a list of leads below</span>
            <span>•</span>
            <span>Step {stepNum} / {totalSteps}</span>
          </div>
          <div className="mt-2 flex gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span key={i} className={cn("h-0.5 flex-1 rounded-full", i < stepNum ? "bg-primary" : "bg-border")} />
            ))}
          </div>
          <DialogTitle className="mt-3">
            {stepNum === 1 && "How would you like to add leads?"}
            {stepNum === 2 && (picked?.label || "Add Leads")}
            {stepNum === 3 && "Choose lead filtering rules for this lead list"}
            {stepNum === 4 && "Give your list a name"}
          </DialogTitle>
          <DialogDescription>
            {stepNum === 1 && "Pick the source you want to import prospects from."}
            {stepNum === 2 && (props.pickedSource === "csv" ? "Upload any CSV structure and map fields." : "Filter profiles in the LinkedIn search and paste the URL below.")}
            {stepNum === 3 && "Define criteria for skipping contacts before enrolling them."}
            {stepNum === 4 && "Provide a descriptive name to organize this list of imported leads."}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Pick Source */}
        {stepNum === 1 && (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 my-4">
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
                        s.badge === "Soon" ? "bg-muted text-muted-foreground" : "bg-primary/20 text-primary"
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

        {/* Step 2: URL Input / CSV Mapping */}
        {stepNum === 2 && (
          <div className="space-y-5 my-4">
            {props.pickedSource === "search_individuals" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Search and Select CRM Contacts</Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="pl-8 text-xs"
                      placeholder="Search by name, company, email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div className="border border-border/60 rounded-lg max-h-60 overflow-y-auto divide-y divide-border/60 bg-muted/10">
                  {loadingContacts ? (
                    <div className="p-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Loading contacts...
                    </div>
                  ) : !searchQuery.trim() ? (
                    <div className="p-4 text-center text-xs text-muted-foreground">
                      Type a name, email, or company to search...
                    </div>
                  ) : dbContacts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-muted-foreground">
                      No matches found for &quot;{searchQuery}&quot;.
                    </div>
                  ) : (
                    dbContacts.map(c => {
                      const checked = selectedContactIds.includes(c.id);
                      return (
                        <label key={c.id} className="flex items-center justify-between p-3 hover:bg-muted/30 cursor-pointer text-xs">
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(val) => {
                                  if (val) {
                                    setSelectedContactIds(prev => [...prev, c.id]);
                                  } else {
                                    setSelectedContactIds(prev => prev.filter(id => id !== c.id));
                                  }
                              }}
                            />
                            <div>
                              <div className="font-semibold text-foreground">{c.name}</div>
                              <div className="text-muted-foreground">{c.title} at {c.company}</div>
                            </div>
                          </div>
                          <div className="text-muted-foreground">{c.email}</div>
                        </label>
                      );
                    })
                  )}
                </div>

                <div className="rounded-lg border border-border/60 bg-muted/30 px-4 py-3 flex items-center justify-between mt-2 text-xs">
                  <span className="text-muted-foreground">Selected prospects to import</span>
                  <span className="text-sm font-semibold text-primary">{selectedContactIds.length}</span>
                </div>
              </div>
            ) : props.pickedSource === "crm_list" ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Select CRM Contact List</Label>
                  {loadingCrmLists ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" /> Loading lists...
                    </div>
                  ) : crmLists.length === 0 ? (
                    <div className="text-sm text-amber-600 dark:text-amber-400 py-2">
                      No contact lists found in your CRM. Import some via CSV or LinkedIn first.
                    </div>
                  ) : (
                    <Select value={selectedCrmListId} onValueChange={setSelectedCrmListId}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select contact list..." />
                      </SelectTrigger>
                      <SelectContent>
                        {crmLists.map((l) => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.name} ({l._count.contacts} prospects)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                
                {resultsFetched && (
                  <div className="rounded-lg border border-border/60 bg-muted/30 px-4 py-3 flex items-center justify-between animate-fade-in mt-2">
                    <span className="text-sm text-muted-foreground">Prospects to import</span>
                    <span className="text-base font-semibold">{totalCount}</span>
                  </div>
                )}
              </div>
            ) : props.pickedSource === "csv" ? (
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
                    <Button className="bg-gradient-primary text-primary-foreground" size="sm" onClick={handleImportMappedCSV}>Map & Go to Filters</Button>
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
              /* URL Input View (Images 2 & 3) */
              <>
                <div className="space-y-2">
                  <Label>Paste source URL / Config path</Label>
                  <div className="relative flex items-center">
                    <Input
                      placeholder="https://www.linkedin.com/search/results/people/?..."
                      value={props.sourceUrl}
                      onChange={(e) => props.setSourceUrl(e.target.value)}
                      className="pr-10"
                    />
                    {isLoadingResults && (
                      <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                    {resultsFetched && !isLoadingResults && (
                      <CheckCircle2 className="absolute right-3 h-4 w-4 text-success" />
                    )}
                  </div>
                </div>

                {resultsFetched && (
                  <div className="space-y-5 animate-fade-in">
                    <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-4 py-3">
                      <span className="text-sm text-muted-foreground">LinkedIn profiles found</span>
                      <span className="text-base font-semibold">{totalCount.toLocaleString()}</span>
                    </div>

                    <div className="space-y-3">
                      <Label>How many profiles would you like to add to this list? <span className="text-muted-foreground">(max 1,000)</span></Label>
                      <RadioGroup
                        value={props.maxProfiles}
                        onValueChange={(v) => props.setMaxProfiles(v as "max" | "custom")}
                        className="grid gap-3 sm:grid-cols-2"
                      >
                        <label className={cn("flex items-center gap-2 rounded-lg border border-border/60 p-3 cursor-pointer transition-all", props.maxProfiles === "max" ? "border-primary/60 bg-primary/5" : "hover:border-border/80")}>
                          <RadioGroupItem value="max" id="max" />
                          <span className="text-sm font-medium">Add maximum profiles</span>
                        </label>
                        <label className={cn("flex items-center gap-2 rounded-lg border border-border/60 p-3 cursor-pointer transition-all", props.maxProfiles === "custom" ? "border-primary/60 bg-primary/5" : "hover:border-border/80")}>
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
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Step 3: Filtering Rules (Image 4) */}
        {stepNum === 3 && (
          <div className="space-y-4 my-4">
            <h3 className="text-sm font-semibold text-foreground">Do not add a lead to the campaign if:</h3>
            <div className="space-y-3.5">
              <div className="flex items-center space-x-3 rounded-lg border border-border/50 p-3 bg-card hover:bg-muted/10 transition-colors">
                <Checkbox
                  id="rule-same-leads"
                  checked={filters.sameLeads}
                  onCheckedChange={(checked) => setFilters((prev) => ({ ...prev, sameLeads: !!checked }))}
                />
                <label htmlFor="rule-same-leads" className="flex items-center gap-1.5 text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                  <span>Same leads found in other campaigns</span>
                  <span className="text-xs text-muted-foreground">(recommended)</span>
                </label>
              </div>

              <div className="flex items-center space-x-3 rounded-lg border border-border/50 p-3 bg-card hover:bg-muted/10 transition-colors">
                <Checkbox
                  id="rule-open-profile"
                  checked={filters.openProfile}
                  onCheckedChange={(checked) => setFilters((prev) => ({ ...prev, openProfile: !!checked }))}
                />
                <label htmlFor="rule-open-profile" className="flex items-center gap-1.5 text-sm font-medium leading-none cursor-pointer">
                  <span>Does not have an open profile</span>
                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                </label>
              </div>

              <div className="flex items-center space-x-3 rounded-lg border border-border/50 p-3 bg-card hover:bg-muted/10 transition-colors">
                <Checkbox
                  id="rule-no-photo"
                  checked={filters.noPhoto}
                  onCheckedChange={(checked) => setFilters((prev) => ({ ...prev, noPhoto: !!checked }))}
                />
                <label htmlFor="rule-no-photo" className="text-sm font-medium leading-none cursor-pointer">
                  No photo on lead&apos;s profile
                </label>
              </div>

              <div className="flex items-center space-x-3 rounded-lg border border-border/50 p-3 bg-card hover:bg-muted/10 transition-colors">
                <Checkbox
                  id="rule-connections"
                  checked={filters.connections500}
                  onCheckedChange={(checked) => setFilters((prev) => ({ ...prev, connections500: !!checked }))}
                />
                <label htmlFor="rule-connections" className="text-sm font-medium leading-none cursor-pointer">
                  Less than 500 connections
                </label>
              </div>

              <div className="flex items-center space-x-3 rounded-lg border border-border/50 p-3 bg-card hover:bg-muted/10 transition-colors">
                <Checkbox
                  id="rule-free-account"
                  checked={filters.freeAccount}
                  onCheckedChange={(checked) => setFilters((prev) => ({ ...prev, freeAccount: !!checked }))}
                />
                <label htmlFor="rule-free-account" className="text-sm font-medium leading-none cursor-pointer">
                  Has a free LinkedIn account
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Name List (Image 5) */}
        {stepNum === 4 && (
          <div className="space-y-4 my-4">
            <div className="space-y-2">
              <Label htmlFor="list-name">List name</Label>
              <Input
                id="list-name"
                placeholder="e.g. VP and Directors, B2B software, SF Bay Area"
                value={listName}
                onChange={(e) => setListName(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-4">
          <div>
            {stepNum > 1 && (
              <Button variant="outline" onClick={() => props.setStep(stepNum - 1)}>
                <ChevronLeft className="mr-1 h-4 w-4" /> Back
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {stepNum === 1 && (
              <Button
                className="bg-gradient-primary text-primary-foreground"
                disabled={!props.pickedSource}
                onClick={() => props.setStep(2)}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}

            {stepNum === 2 && props.pickedSource !== "csv" && (
              <Button
                className="bg-gradient-primary text-primary-foreground"
                disabled={!resultsFetched || isLoadingResults}
                onClick={() => props.setStep(3)}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}

            {stepNum === 3 && (
              <Button
                className="bg-gradient-primary text-primary-foreground"
                onClick={() => props.setStep(4)}
              >
                Next <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}

            {stepNum === 4 && (
              <Button
                className="bg-gradient-primary text-primary-foreground"
                disabled={isSubmitting || !listName.trim()}
                onClick={handleCreateList}
              >
                {isSubmitting ? "Creating list..." : "Create a list"}
              </Button>
            )}
          </div>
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
