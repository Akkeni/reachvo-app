"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const wizardSchema = z.object({
  name: z.string().min(2, { message: "Campaign name must be at least 2 characters." }).max(80),
  folder: z.string().optional(),
  tags: z.string().optional(),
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

import { LeadsStep, LeadSourceDialog, importSampleLeads } from "./components/leads-step";
import type { Lead } from "./components/leads-step";
import { TemplateStep } from "./components/template-step";
import { SettingsStep } from "./components/settings-step";
import { SequenceStep } from "./components/sequence-step";
import type { SeqStep } from "./components/sequence-step/node-types";
import { CAMPAIGN_TEMPLATES } from "@/lib/templates-data";

// DEFAULT_SEQUENCE — uses valid StepKind values that match DB typeName directly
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

// Bumped cache key to invalidate nested format caches
const LOCAL_STORAGE_KEY = "reachvo_campaign_wizard_draft_v2";

export default function NewCampaignWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState<StepId>("details");
  const [loading, setLoading] = useState(false);
  const idx = STEPS.findIndex((s) => s.id === step);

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
      name: "",
      folder: "",
      tags: "",
    },
  });

  const nameVal = watch("name");
  const folderVal = watch("folder");
  const tagsVal = watch("tags");

  // Step 2 leads state
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [sourceStep, setSourceStep] = useState<number>(1);
  const [pickedSource, setPickedSource] = useState<string>("search");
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

  // Load step types and default schedule from DB on mount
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
            // Only set if still uninitialized (sentinel value "")
            setScheduleId((prev) => (prev === "" ? defaultSchedule.id : prev));
          } else {
            // No schedules in DB, set to null
            setScheduleId((prev) => (prev === "" ? null : prev));
          }
        }
      } catch (e) {
        console.error("Failed to load default schedule", e);
      }
    }

    loadStepTypes();
    loadDefaultSchedule();
  }, []);

  // Load wizard cache from sessionStorage on mount
  useEffect(() => {
    if (hasRestored.current) return;
    hasRestored.current = true;
    try {
      const cached = sessionStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.name) setValue("name", parsed.name);
        if (parsed.folder) setValue("folder", parsed.folder);
        if (parsed.tags) setValue("tags", parsed.tags);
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
        toast.info("Restored campaign configuration draft from session cache");
      }
    } catch (e) {
      console.error("Failed to restore wizard cache", e);
    }
  }, [setValue]);

  // Save wizard state to sessionStorage when states change.
  // Attachments contain base64-encoded file data which can be several MB — we
  // intentionally strip the `data` field before persisting to avoid hitting the
  // browser's ~5 MB sessionStorage quota.
  useEffect(() => {
    try {
      // Strip base64 data URIs from HTML body content and attachment data fields
      // before persisting to sessionStorage to stay within the ~5 MB quota.
      // NOTE: We deliberately avoid regex on large strings — running .replace() with a
      // greedy regex over a 26 MB base64 blob causes a RangeError (call stack overflow).
      // Instead we use a safe indexOf scan that never recurses.
      const MAX_FIELD_CHARS = 200_000; // ~200 KB — anything larger is binary data, not text
      const PLACEHOLDER = 'src="[inline-media-stripped]"';
      const stripBase64FromHtml = (html: string): string => {
        if (html.length > MAX_FIELD_CHARS) return ""; // bail — it's binary, not text
        // Safe, non-regex scan for data URIs
        let result = "";
        let cursor = 0;
        while (cursor < html.length) {
          const start = html.indexOf('src="data:', cursor);
          if (start === -1) { result += html.slice(cursor); break; }
          const end = html.indexOf('"', start + 10); // find closing quote after src="data:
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
              // Strip base64 data URIs from all string fields (e.g. email body HTML)
              ...Object.fromEntries(
                Object.entries(step.config_data).map(([k, v]) => [
                  k,
                  typeof v === "string" ? stripBase64FromHtml(v) : v,
                ])
              ),
              // Strip attachment binary data
              attachments: (step.config_data.attachments || []).map(
                ({ data: _omit, ...meta }: { data: string; [key: string]: any }) => meta
              ),
            }
          : step.config_data,
      }));

      const draft = {
        name: nameVal,
        folder: folderVal,
        tags: tagsVal,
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
      };
      sessionStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(draft));
    } catch (e) {
      console.error("Failed to save campaign wizard draft to sessionStorage:", e);
    }
  }, [nameVal, folderVal, tagsVal, leads, templateId, sequence, schedule, date, time, tz, trackOpens, trackClicks, scheduleId]);

  function go(dir: 1 | -1) {
    const next = STEPS[Math.min(STEPS.length - 1, Math.max(0, idx + dir))];
    setStep(next.id);
  }

  function canAdvance() {
    if (step === "details") return nameVal.trim().length > 1;
    if (step === "leads") return leads.length > 0;
    if (step === "template") return templateId !== null;
    if (step === "sequence") return sequence.length > 0;
    return true;
  }

  // Maps flat sequence steps to backend — step.kind IS the DB typeName now.
  // Only "delay" maps to the DB value "wait"; all others pass through directly.
  function mapStepsToBackend(seq: SeqStep[], stepTypes: any[]): any[] {
    return seq.map((step) => {
      const dbTypeName: string = step.kind === "condition" && step.conditionType ? step.conditionType : step.kind;

      const matchedType = stepTypes.find((t: any) => t.typeName === dbTypeName);
      const stepTypeId = matchedType ? matchedType.id : (stepTypes[0]?.id || "default_id");

      return {
        tempId: step.id,
        step_type_id: stepTypeId,
        parent_step_id: step.parent_step_id,
        branch: step.branch === "main" ? undefined : step.branch,
        delay_time: step.delayDays || 0,
        delay_unit: step.delayUnit || "days",
        config_data: step.config_data || {},
      };
    });
  }

  // Unified submission helper (Fixes DRY violation)
  async function submitCampaign(mode: "launch" | "draft") {
    setLoading(true);
    try {
      // 1. Create campaign
      const resCampaign = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameVal,
          newFolderName: folderVal || undefined,
          tags: tagsVal ? tagsVal.split(",").map((t) => ({ name: t.trim() })) : [],
        }),
      });
      const campaignJson = await resCampaign.json();
      if (!resCampaign.ok || !campaignJson.success) {
        throw new Error(campaignJson.error || "Failed to create campaign");
      }
      const createdCampaignId = campaignJson.data.id;

      // 2. Fetch available step types
      const resTypes = await fetch("/api/campaigns/steps/types");
      const typesJson = await resTypes.json();
      if (!resTypes.ok || !typesJson.success) {
        throw new Error("Failed to load step types");
      }
      const stepTypes = typesJson.data;

      // 3. Map flat steps directly
      const mappedSteps = mapStepsToBackend(sequence, stepTypes);

      // 4. Save sequence
      const resSequence = await fetch(`/api/campaigns/${createdCampaignId}/save-sequence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steps: mappedSteps }),
      });
      const seqJson = await resSequence.json();
      if (!resSequence.ok || !seqJson.success) {
        throw new Error("Failed to save campaign sequence steps");
      }

      // 5. Enroll leads
      const resAssign = await fetch(`/api/campaigns/${createdCampaignId}/assign-contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contacts: leads.map((l) => ({
            name: l.name,
            email: l.email || null,
            company: l.company || null,
            title: l.title || null,
          })),
        }),
      });
      const assignJson = await resAssign.json();
      if (!resAssign.ok || !assignJson.success) {
        throw new Error(assignJson.error || "Failed to enroll leads in campaign");
      }

      // 6. Schedule if launched
      if (mode === "launch") {
        const resLaunch = await fetch(`/api/campaigns/${createdCampaignId}/schedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: schedule,
            date: date || undefined,
            timezone: tz,
            schedule_id: scheduleId || undefined,
          }),
        });
        const launchJson = await resLaunch.json();
        if (!resLaunch.ok || !launchJson.success) {
          throw new Error("Failed to launch campaign");
        }

        toast.success("Campaign launched successfully", {
          description: `${nameVal} • ${leads.length} prospects enrolled`,
        });
      } else {
        toast.success("Draft campaign configuration saved");
      }

      sessionStorage.removeItem(LOCAL_STORAGE_KEY);
      router.push("/outreach/linkedin");
    } catch (err: any) {
      toast.error(err.message || `Failed to ${mode} campaign`);
    } finally {
      setLoading(false);
    }
  }

  function handleCancelWizard() {
    sessionStorage.removeItem(LOCAL_STORAGE_KEY);
    router.push("/outreach/linkedin");
  }

  function applyTemplate(id: string) {
    setTemplateId(id);
    if (id === "custom") {
      setSequence([]);
    } else {
      const found = CAMPAIGN_TEMPLATES.find((t) => t.id === id);
      if (found) {
        // Deep clone steps to avoid reference sharing
        setSequence(JSON.parse(JSON.stringify(found.steps)));
      } else {
        setSequence(DEFAULT_SEQUENCE);
      }
    }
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
                  <div className="space-y-2">
                    <Label htmlFor="folder">Folder</Label>
                    <Input id="folder" placeholder="e.g., Q1 prospecting" {...register("folder")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tags">Tags</Label>
                    <Input id="tags" placeholder="saas, founders, q1" {...register("tags")} />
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
        onCSVImport={(parsedLeads) => {
          setLeads((prev) => [...prev, ...parsedLeads]);
          toast.success(`Successfully imported ${parsedLeads.length} leads from CSV.`);
          setSourceOpen(false);
        }}
      />
    </div>
  );
}

/* ---------------- Stepper Component ---------------- */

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
