"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  ChevronsUpDown,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { CampaignProvider, useCampaign } from "@/context/CampaignContext";
import { LeadsStep, LeadSourceDialog, importSampleLeads } from "./components/leads-step";
import type { Lead } from "./components/leads-step";
import { TemplateStep } from "./components/template-step";
import { SettingsStep } from "./components/settings-step";
import { SequenceStep } from "./components/sequence-step";
import type { SeqStep } from "./components/sequence-step/node-types";
import { isStepConfigComplete } from "./components/sequence-step/node-types";
import { CAMPAIGN_TEMPLATES } from "@/lib/templates-data";

const wizardSchema = z.object({
  name: z.string().min(2, { message: "Campaign name must be at least 2 characters." }).max(80),
});

type WizardFormValues = z.infer<typeof wizardSchema>;
type StepId = "details" | "leads" | "template" | "sequence" | "settings";

const STEPS: { id: StepId; label: string; description: string }[] = [
  { id: "details", label: "Details", description: "Name & tags" },
  { id: "leads", label: "Leads", description: "Add prospects" },
  { id: "template", label: "Template", description: "Pick a starting point" },
  { id: "sequence", label: "Sequence", description: "Build your flow" },
  { id: "settings", label: "Schedule", description: "Launch settings" },
];

const DEFAULT_SEQUENCE: SeqStep[] = [
  {
    id: "s1",
    kind: "linkedin_profile_visit",
    label: "View profile",
    branch: "main",
    parent_step_id: null,
    delayDays: 0,
    config_data: {},
  },
  {
    id: "s2",
    kind: "linkedin_invitation",
    label: "Send invite",
    branch: "main",
    parent_step_id: "s1",
    delayDays: 1,
    config_data: {
      message: "Hi {{firstName}}, loved your recent post on {{topic}}.",
      include_note: true,
    },
  },
  {
    id: "s3",
    kind: "linkedin_message",
    label: "Send message",
    branch: "main",
    parent_step_id: "s2",
    delayDays: 3,
    config_data: {
      message: "Thanks for connecting! Quick thought…",
    },
  },
];

const LOCAL_STORAGE_KEY = "reachvo_campaign_wizard_draft_v2";

export default function NewCampaignWizardPage() {
  return (
    <CampaignProvider>
      <CampaignWizardInner />
    </CampaignProvider>
  );
}

function CampaignWizardInner() {
  const router = useRouter();
  const {
    campaignId,
    setCampaignId,
    campaignName,
    setCampaignName,
    folderId,
    setFolderId,
    selectedTags,
    setSelectedTags,
    currentStep,
    setCurrentStep,
    setSequenceSteps,
    sequenceSteps,
    setRecipients,
    recipients,
    scheduleMode,
    scheduleDate,
    scheduleTimezone,
    scheduleId: contextScheduleId,
    setScheduleSettings,
    createDraftCampaign,
    saveSequence,
    assignRecipients,
    submitSchedule,
    loadCampaignDraft,
    resetWizard,
  } = useCampaign();

  const searchParams = useSearchParams();
  const editId = searchParams?.get("id") || searchParams?.get("edit");

  const step = STEPS[currentStep].id;
  const setStep = (id: StepId) => {
    const targetIdx = STEPS.findIndex(s => s.id === id);
    if (targetIdx !== -1) {
      setCurrentStep(targetIdx);
    }
  };

  const [loading, setLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState(!!editId && !campaignId);
  const idx = currentStep;

  // Form hooks for details validation
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<WizardFormValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      name: campaignName || "",
    },
  });

  const nameVal = watch("name");

  const [dbFolders, setDbFolders] = useState<{ id: string; name: string }[]>([]);
  const [dbTags, setDbTags] = useState<{ id: string; name: string }[]>([]);
  const [creatingNewFolder, setCreatingNewFolder] = useState(false);
  const [newFolderNameValue, setNewFolderNameValue] = useState("");
  const [tagSearch, setTagSearch] = useState("");
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);

  // Step 2 leads state
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [sourceStep, setSourceStep] = useState<number>(1);
  const [pickedSource, setPickedSource] = useState<string>("crm_list");
  const [sourceUrl, setSourceUrl] = useState("");
  const [maxProfiles, setMaxProfiles] = useState<"max" | "custom">("max");
  const [customCount, setCustomCount] = useState(100);

  // Step 3 templates state
  const [templateId, setTemplateId] = useState<string | null>(null);

  // Step 4 sequence state (flat array)
  const [sequence, setSequence] = useState<SeqStep[]>(DEFAULT_SEQUENCE);
  const [stepTypes, setStepTypes] = useState<any[]>([]);

  // Step 5 schedule settings state
  const [schedule, setSchedule] = useState<"now" | "later">("now");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [tz, setTz] = useState("UTC");
  const [trackOpens, setTrackOpens] = useState(true);
  const [trackClicks, setTrackClicks] = useState(true);
  const [scheduleId, setScheduleId] = useState<string | null>("");

  const hasRestored = useRef(false);

  // Load step types, default schedule, folders and tags from DB on mount
  useEffect(() => {
    async function loadStepTypes() {
      try {
        const res = await fetch("/api/campaigns/steps/types");
        const json = await res.json();
        if (res.ok && json.success) {
          setStepTypes(json.data || []);
        }
      } catch (e) {
        console.error("Failed to load step types", e);
      }
    }

    async function loadDefaultSchedule() {
      try {
        const res = await fetch("/api/campaigns/schedules/all");
        const json = await res.json();
        if (res.ok && json.success) {
          const data = json.data || [];
          if (data.length > 0) {
            const defaultSchedule = data.find((s: any) => s.isDefault) ?? data[0];
            setScheduleId((prev) => (prev === "" ? defaultSchedule.id : prev));
          } else {
            setScheduleId((prev) => (prev === "" ? null : prev));
          }
        }
      } catch (e) {
        console.error("Failed to load default schedule", e);
      }
    }

    async function loadFoldersAndTags() {
      try {
        const [fRes, tRes] = await Promise.all([
          fetch("/api/campaigns/folders"),
          fetch("/api/campaigns/tags"),
        ]);
        if (fRes.ok) {
          const json = await fRes.json();
          if (json.success && Array.isArray(json.data)) setDbFolders(json.data);
        }
        if (tRes.ok) {
          const json = await tRes.json();
          if (json.success && Array.isArray(json.data)) setDbTags(json.data);
        }
      } catch (err) {
        console.error("Failed to load folders/tags:", err);
      }
    }

    loadStepTypes();
    loadDefaultSchedule();
    loadFoldersAndTags();
  }, []);

  // Sync context details back to form fields when loaded
  useEffect(() => {
    if (campaignName) setValue("name", campaignName);
  }, [campaignName, setValue]);

  // Load campaign draft if id is passed in search query
  const loadInitiatedRef = useRef<string | null>(null);
  useEffect(() => {
    if (editId && !campaignId && loadInitiatedRef.current !== editId) {
      loadInitiatedRef.current = editId;
      setDraftLoading(true);
      loadCampaignDraft(editId).then((success) => {
        if (success) {
          toast.success("Loaded campaign draft for editing");
        } else {
          toast.error("Failed to load campaign draft");
        }
        setDraftLoading(false);
      });
    }
  }, [editId, campaignId, loadCampaignDraft]);

  // Sync loaded draft sequence steps and recipients to local states
  useEffect(() => {
    if (campaignId) {
      if (recipients && recipients.length > 0) {
        setLeads(recipients.map((r: any) => ({
          id: r.id,
          name: r.name,
          title: r.title || 'Prospect',
          company: r.company || 'Unknown',
          email: r.email,
          linkedinUrl: r.linkedin
        })));
      }
      if (sequenceSteps && sequenceSteps.length > 0) {
        setSequence(sequenceSteps.map((s: any) => ({
          id: s.tempId || s.id || '',
          kind: s.stepType?.key || s.step_type_id,
          label: s.label || '',
          branch: s.branch || 'main',
          parent_step_id: s.parent_step_id || null,
          delayDays: s.delayTime ?? 0,
          delayUnit: s.delayUnit || 'days',
          config_data: s.config_data || {}
        })));
      }
    }
  }, [campaignId, recipients, sequenceSteps]);

  // Clean up session storage and context on page unmount (routing away)
  useEffect(() => {
    let isUnloading = false;
    const handleBeforeUnload = () => {
      isUnloading = true;
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      if (!isUnloading) {
        sessionStorage.removeItem(LOCAL_STORAGE_KEY);
        resetWizard();
      }
    };
  }, [resetWizard]);

  // Synchronize local sequence edits back to context
  const prevSeqRef = useRef("");
  useEffect(() => {
    const formattedSteps = sequence.map(s => {
      const dbType = stepTypes.find(t => t.key === s.kind);
      return {
        id: s.id.startsWith('s') || s.id.startsWith('step_') ? undefined : s.id,
        tempId: s.id,
        step_type_id: dbType ? dbType.id : s.kind,
        delayTime: s.delayDays,
        delayUnit: s.delayUnit,
        config_data: s.config_data,
        branch: s.branch,
        parent_step_id: s.parent_step_id || undefined,
        label: s.label
      };
    });
    
    const nextSerialized = JSON.stringify(formattedSteps);
    if (prevSeqRef.current !== nextSerialized) {
      prevSeqRef.current = nextSerialized;
      setSequenceSteps(formattedSteps);
    }
  }, [sequence, setSequenceSteps]);

  // Synchronize local leads back to context
  const prevLeadsRef = useRef("");
  useEffect(() => {
    const formattedRecipients = leads.map(l => {
      const name = l.name || 'Prospect';
      return {
        id: l.id,
        name,
        firstName: name.split(' ')[0] || 'Prospect',
        lastName: name.split(' ').slice(1).join(' ') || undefined,
        workEmail: l.email,
        company: l.company,
        title: l.title
      };
    });
    
    const nextSerialized = JSON.stringify(formattedRecipients);
    if (prevLeadsRef.current !== nextSerialized) {
      prevLeadsRef.current = nextSerialized;
      setRecipients(formattedRecipients);
    }
  }, [leads, setRecipients]);

  // Load wizard cache from sessionStorage on mount
  useEffect(() => {
    if (hasRestored.current) return;
    hasRestored.current = true;
    try {
      const cached = sessionStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.name) {
          setValue("name", parsed.name);
          setCampaignName(parsed.name);
        }
        if (parsed.folderId) {
          setFolderId(parsed.folderId);
        }
        if (parsed.tags && Array.isArray(parsed.tags)) {
          setSelectedTags(parsed.tags);
        }
        if (parsed.leads) setLeads(parsed.leads);
        if (parsed.templateId) setTemplateId(parsed.templateId);
        if (parsed.sequence) setSequence(parsed.sequence);
        if (parsed.schedule) setSchedule(parsed.schedule);
        if (parsed.date) setDate(parsed.date);
        if (parsed.time) setTime(parsed.time);
        if (parsed.tz) setTz(parsed.tz);
        if (parsed.trackOpens !== undefined) setTrackOpens(parsed.trackOpens);
        if (parsed.trackClicks !== undefined) setTrackClicks(parsed.trackClicks);
        if (parsed.scheduleId !== undefined) setScheduleId(parsed.scheduleId);
        if (parsed.campaignId) setCampaignId(parsed.campaignId);
        toast.info("Restored campaign configuration draft from session cache");
      }
    } catch (e) {
      console.error("Failed to restore wizard cache", e);
    }
  }, [setValue, setCampaignId, setCampaignName, setFolderId, setSelectedTags]);

  // Save wizard state to sessionStorage when states change
  useEffect(() => {
    try {
      const MAX_FIELD_CHARS = 200_000;
      const PLACEHOLDER = 'src="[inline-media-stripped]"';
      const stripBase64FromHtml = (html: string): string => {
        if (html.length > MAX_FIELD_CHARS) return "";
        let result = "";
        let cursor = 0;
        while (cursor < html.length) {
          const start = html.indexOf('src="data:', cursor);
          if (start === -1) { result += html.slice(cursor); break; }
          const end = html.indexOf('"', start + 10);
          if (end === -1) { result += html.slice(cursor); break; }
          result += html.slice(cursor, start) + PLACEHOLDER;
          cursor = end + 1;
        }
        return result;
      };

      const sanitizedSequence = sequence.map((step) => ({
        ...step,
        config_data: step.config_data
          ? {
              ...step.config_data,
              ...Object.fromEntries(
                Object.entries(step.config_data).map(([k, v]) => [
                  k,
                  typeof v === "string" ? stripBase64FromHtml(v) : v,
                ])
              ),
              attachments: (step.config_data.attachments || []).map(
                ({ data: _omit, ...meta }: { data: string; [key: string]: any }) => meta
              ),
            }
          : step.config_data,
      }));

      const draft = {
        name: nameVal,
        folderId,
        tags: selectedTags,
        leads,
        templateId,
        sequence: sanitizedSequence,
        schedule,
        date,
        time,
        tz,
        trackOpens,
        trackClicks,
        scheduleId,
        campaignId,
      };
      sessionStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(draft));
    } catch (e) {
      console.error("Failed to save campaign wizard draft to sessionStorage:", e);
    }
  }, [nameVal, folderId, selectedTags, creatingNewFolder, newFolderNameValue, leads, templateId, sequence, schedule, date, time, tz, trackOpens, trackClicks, scheduleId, campaignId]);

  async function go(dir: 1 | -1) {
    if (dir === 1) {
      if (step === "details") {
        if (!nameVal.trim()) {
          toast.error("Please enter a campaign name.");
          return;
        }
        setCampaignName(nameVal);
        
        setLoading(true);
        try {
          const draftId = await createDraftCampaign(
            nameVal,
            creatingNewFolder ? null : folderId,
            selectedTags,
            creatingNewFolder ? newFolderNameValue : undefined
          );
          if (!draftId) return; // Halt if draft initialization fails
        } catch (err: any) {
          toast.error("Failed to initialize draft: " + err.message);
          return;
        } finally {
          setLoading(false);
        }
      } else if (step === "sequence") {
        const validation = validateSequence(sequence);
        if (!validation.valid) {
          validation.errors.forEach(err => toast.warning(err));
          return;
        }

        setLoading(true);
        try {
          const saved = await saveSequence();
          if (!saved) {
            toast.error("Failed to save sequence configuration.");
            return;
          }
        } catch (err: any) {
          toast.error("Error saving sequence: " + err.message);
          return;
        } finally {
          setLoading(false);
        }
      }
    }
    const next = STEPS[Math.min(STEPS.length - 1, Math.max(0, idx + dir))];
    setStep(next.id);
  }

  function canAdvance() {
    if (step === "details") return nameVal.trim().length > 1;
    if (step === "leads") return leads.length > 0;
    if (step === "template") return templateId !== null;
    if (step === "sequence") return sequence.length > 0 && validateSequence(sequence).valid;
    return true;
  }

  function validateSequence(seq: SeqStep[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    if (seq.length === 0) {
      return { valid: false, errors: ["Sequence cannot be empty."] };
    }

    for (const step of seq) {
      if (!isStepConfigComplete(step)) {
        errors.push(`Step "${step.label || step.kind}" needs configuration.`);
      }

      if (step.kind === "condition") {
        const yesBranchChildren = seq.filter(s => s.parent_step_id === step.id && s.branch === "yes");
        const noBranchChildren = seq.filter(s => s.parent_step_id === step.id && s.branch === "no");
        
        if (yesBranchChildren.length === 0) {
          errors.push(`Condition "${step.label}" is missing a step in the 'Yes' branch.`);
        }
        if (noBranchChildren.length === 0) {
          errors.push(`Condition "${step.label}" is missing a step in the 'No' branch.`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  async function submitCampaign(mode: "launch" | "draft") {
    setLoading(true);
    try {
      // 1. Create/Update campaign
      let activeCampaignId = campaignId;
      if (!activeCampaignId) {
        setCampaignName(nameVal);
        
        const createdId = await createDraftCampaign(
          nameVal,
          creatingNewFolder ? null : folderId,
          selectedTags,
          creatingNewFolder ? newFolderNameValue : undefined
        );
        if (!createdId) throw new Error("Failed to create campaign draft");
        activeCampaignId = createdId;
      } else {
        const updateRes = await fetch(`/api/campaigns/${activeCampaignId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: nameVal,
            folderId: creatingNewFolder ? undefined : (folderId || null),
            tags: selectedTags.map(t => ({ id: t.id, name: t.name }))
          })
        });
        if (!updateRes.ok) throw new Error("Failed to update campaign details");
      }

      // 4. Schedule campaign if mode === "launch"
      if (mode === "launch") {
        const scheduleParams = {
          mode: schedule,
          date: date || undefined,
          timezone: tz,
          scheduleId: scheduleId
        };
        setScheduleSettings(scheduleParams);

        const scheduled = await submitSchedule(scheduleParams);
        if (!scheduled) throw new Error("Failed to launch campaign");

        toast.success("Campaign launched successfully", {
          description: `${nameVal} • ${leads.length} prospects enrolled`,
        });
      } else {
        toast.success("Draft campaign configuration saved");
      }

      resetWizard();
      router.push("/outreach");
    } catch (err: any) {
      toast.error(err.message || `Failed to ${mode} campaign`);
    } finally {
      setLoading(false);
    }
  }

  function handleCancelWizard() {
    resetWizard();
    sessionStorage.removeItem(LOCAL_STORAGE_KEY);
    router.push("/outreach");
  }

  function applyTemplate(id: string) {
    setTemplateId(id);
    if (id === "custom") {
      setSequence([]);
    } else {
      const found = CAMPAIGN_TEMPLATES.find((t) => t.id === id);
      if (found) {
        setSequence(JSON.parse(JSON.stringify(found.steps)));
      } else {
        setSequence(DEFAULT_SEQUENCE);
      }
    }
  }

  if (draftLoading) {
    return ( 
      <div className="flex h-[60vh] flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground animate-pulse">Loading campaign draft details...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create new campaign</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set up a multichannel outreach campaign in a few guided steps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {idx > 0 && (
            <Button variant="outline" size="sm" onClick={() => go(-1)}>
              <ChevronLeft className="mr-1 h-4 w-4" /> Back
            </Button>
          )}
          {idx < STEPS.length - 1 ? (
            <Button
              size="sm"
              className="bg-gradient-primary text-primary-foreground"
              disabled={!canAdvance()}
              onClick={() => go(1)}
            >
              Next <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <>
              <Button 
                variant="outline" 
                size="sm"
                disabled={loading}
                onClick={() => submitCampaign("draft")}
              >
                Save as draft
              </Button>
              <Button 
                className="bg-gradient-primary text-primary-foreground" 
                size="sm"
                disabled={loading}
                onClick={() => submitCampaign("launch")}
              >
                {loading ? "Launching..." : (
                  <>
                    <Sparkles className="mr-1 h-4 w-4" /> Launch campaign
                  </>
                )}
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8 ml-2" aria-label="Cancel" onClick={handleCancelWizard}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <Stepper currentIdx={idx} />

      <Card className="border-border/60">
        <CardContent className="p-6 md:p-8">
          {step === "details" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold">Campaign details</h2>
                <p className="text-sm text-muted-foreground">
                  Give your campaign a clear, internal name so your team can find it later.
                </p>
              </div>
              <div className="grid gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name">Campaign name</Label>
                  <Input 
                    id="name" 
                    placeholder="e.g., Q1 SaaS founders outreach" 
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name.message}</p>
                  )}
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {/* ── Folder selector ── */}
                  <div className="space-y-2">
                    <Label htmlFor="folder-select">Folder <span className="text-muted-foreground font-normal">(optional)</span></Label>
                    {!creatingNewFolder ? (
                      <Select
                        value={folderId ?? ""}
                        onValueChange={(val) => {
                          if (val === "__new__") {
                            setCreatingNewFolder(true);
                            setFolderId(null);
                          } else {
                            setFolderId(val || null);
                          }
                        }}
                      >
                        <SelectTrigger id="folder-select" className="w-full">
                          <SelectValue placeholder="Select a folder…" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">No folder</SelectItem>
                          {dbFolders.map((f) => (
                            <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                          ))}
                          <SelectItem value="__new__" className="text-primary font-medium">+ Create new folder…</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          id="new-folder-input"
                          autoFocus
                          placeholder="New folder name…"
                          value={newFolderNameValue}
                          onChange={(e) => setNewFolderNameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.preventDefault();
                            if (e.key === "Escape") { setCreatingNewFolder(false); setNewFolderNameValue(""); }
                          }}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="shrink-0"
                          aria-label="Cancel new folder"
                          onClick={() => { setCreatingNewFolder(false); setNewFolderNameValue(""); }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* ── Tags multi-select ── */}
                  <div className="space-y-2">
                    <Label htmlFor="tags-trigger">Tags <span className="text-muted-foreground font-normal">(optional)</span></Label>
                    <Popover open={tagPopoverOpen} onOpenChange={setTagPopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          id="tags-trigger"
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={tagPopoverOpen}
                          className={cn("w-full justify-between font-normal", selectedTags.length === 0 && "text-muted-foreground")}
                        >
                          {selectedTags.length > 0
                            ? `${selectedTags.length} tag${selectedTags.length > 1 ? "s" : ""} selected`
                            : "Select or create tags…"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-0" align="start">
                        <Command>
                          <CommandInput
                            placeholder="Search or create tag…"
                            value={tagSearch}
                            onValueChange={setTagSearch}
                          />
                          <CommandList>
                            <CommandEmpty>
                              {tagSearch.trim() ? (
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-primary hover:bg-accent cursor-pointer"
                                  onClick={() => {
                                    const name = tagSearch.trim();
                                    if (!name || selectedTags.some((t) => t.name.toLowerCase() === name.toLowerCase())) return;
                                    setSelectedTags([...selectedTags, { name }]);
                                    setTagSearch("");
                                  }}
                                >
                                  <span className="font-medium">+ Create tag</span> &ldquo;{tagSearch.trim()}&rdquo;
                                </button>
                              ) : (
                                <span className="px-3 py-2 text-sm text-muted-foreground">No tags found.</span>
                              )}
                            </CommandEmpty>
                            <CommandGroup>
                              {dbTags
                                .filter((t) => t.name.toLowerCase().includes(tagSearch.toLowerCase()))
                                .map((t) => {
                                  const isSelected = selectedTags.some((s) => s.name.toLowerCase() === t.name.toLowerCase());
                                  return (
                                    <CommandItem
                                      key={t.id}
                                      value={t.name}
                                      onSelect={() => {
                                        if (isSelected) {
                                          setSelectedTags(selectedTags.filter((s) => s.name.toLowerCase() !== t.name.toLowerCase()));
                                        } else {
                                          setSelectedTags([...selectedTags, { id: t.id, name: t.name }]);
                                        }
                                      }}
                                    >
                                      <Check className={cn("mr-2 h-4 w-4", isSelected ? "opacity-100" : "opacity-0")} />
                                      {t.name}
                                    </CommandItem>
                                  );
                                })}
                              {tagSearch.trim() && !dbTags.some((t) => t.name.toLowerCase() === tagSearch.toLowerCase()) && (
                                <CommandItem
                                  value={`__create__${tagSearch}`}
                                  onSelect={() => {
                                    const name = tagSearch.trim();
                                    if (!name || selectedTags.some((t) => t.name.toLowerCase() === name.toLowerCase())) return;
                                    setSelectedTags([...selectedTags, { name }]);
                                    setTagSearch("");
                                  }}
                                  className="text-primary font-medium"
                                >
                                  <span className="mr-2">+</span> Create &ldquo;{tagSearch.trim()}&rdquo;
                                </CommandItem>
                              )}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {/* Tag badges */}
                    {selectedTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedTags.map((tag) => (
                          <Badge key={tag.name} variant="secondary" className="gap-1 pr-1">
                            {tag.name}
                            <button
                              type="button"
                              aria-label={`Remove tag ${tag.name}`}
                              className="ml-0.5 rounded-full hover:bg-muted-foreground/20 p-0.5"
                              onClick={() => setSelectedTags(selectedTags.filter((t) => t.name !== tag.name))}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === "leads" && (
            <LeadsStep
              leads={leads}
              setLeads={setLeads}
              openSource={() => {
                setSourceStep(1);
                setSourceOpen(true);
              }}
            />
          )}

          {step === "template" && (
            <TemplateStep templateId={templateId} onPick={applyTemplate} />
          )}

          {step === "sequence" && (
            <SequenceStep sequence={sequence} setSequence={setSequence} stepTypes={stepTypes} />
          )}

          {step === "settings" && (
            <SettingsStep
              schedule={schedule}
              setSchedule={setSchedule}
              date={date}
              setDate={setDate}
              time={time}
              setTime={setTime}
              tz={tz}
              setTz={setTz}
              trackOpens={trackOpens}
              setTrackOpens={setTrackOpens}
              trackClicks={trackClicks}
              setTrackClicks={setTrackClicks}
              leadCount={leads.length}
              name={nameVal}
              scheduleId={scheduleId}
              setScheduleId={setScheduleId}
            />
          )}
        </CardContent>
      </Card>

      <LeadSourceDialog
        open={sourceOpen}
        onOpenChange={setSourceOpen}
        step={sourceStep}
        setStep={setSourceStep}
        pickedSource={pickedSource}
        setPickedSource={setPickedSource}
        sourceUrl={sourceUrl}
        setSourceUrl={setSourceUrl}
        maxProfiles={maxProfiles}
        setMaxProfiles={setMaxProfiles}
        customCount={customCount}
        setCustomCount={setCustomCount}
        onComplete={(count) => {
          importSampleLeads(count, setLeads);
          setSourceOpen(false);
        }}
        onCSVImport={async (parsedLeads) => {
          setLeads((prev) => [...prev, ...parsedLeads]);
          toast.success(`Successfully imported ${parsedLeads.length} leads.`);
          setSourceOpen(false);

          if (campaignId) {
            try {
              const formatted = parsedLeads.map(l => {
                const name = l.name || 'Prospect';
                return {
                  id: l.id,
                  name,
                  firstName: name.split(' ')[0] || 'Prospect',
                  lastName: name.split(' ').slice(1).join(' ') || undefined,
                  workEmail: l.email,
                  company: l.company,
                  title: l.title
                };
              });
              await assignRecipients(formatted);
            } catch (err) {
              console.error("Failed to auto-assign imported leads to campaign:", err);
            }
          }
        }}
      />
    </div>
  );
}

function Stepper({ currentIdx }: { currentIdx: number }) {
  return (
    <ol className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {STEPS.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        return (
          <li
            key={s.id}
            className={cn(
              "flex items-center gap-3 rounded-lg border border-border/60 bg-card/50 p-3",
              active && "border-primary/50 bg-primary/5 shadow-elegant"
            )}
          >
            <span
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold",
                done && "border-primary bg-primary text-primary-foreground",
                active && "border-primary text-primary",
                !done && !active && "border-border text-muted-foreground"
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <div className="min-w-0">
              <div className={cn("text-sm font-semibold leading-tight", active ? "text-foreground" : "text-muted-foreground")}>
                {s.label}
              </div>
              <div className="truncate text-xs text-muted-foreground">{s.description}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
