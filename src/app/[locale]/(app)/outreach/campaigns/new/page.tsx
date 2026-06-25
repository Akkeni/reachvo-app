"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Check,
  ChevronRight,
  ChevronLeft,
  X,
  Search,
  Users,
  UserPlus,
  Calendar,
  MessageSquarePlus,
  Contact,
  Link2,
  Upload,
  Network,
  Mail,
  Trash2,
  Plus,
  Clock,
  GitBranch,
  Eye,
  ThumbsUp,
  UserCheck,
  Send,
  Sparkles,
  Star,
  Layers,
  Globe,
} from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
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

type Lead = { id: string; name: string; title: string; company: string; email?: string };
type StepKind =
  | "view_profile"
  | "like_post"
  | "follow"
  | "send_invite"
  | "message"
  | "email"
  | "endorse"
  | "delay"
  | "condition"
  | "end";
type SeqStep = {
  id: string;
  kind: StepKind;
  label?: string;
  delayDays?: number;
  note?: string;
};

const SAMPLE_LEADS: Lead[] = [
  { id: "l1", name: "Priya Sharma", title: "Head of Growth", company: "Nimbus AI", email: "priya@nimbus.ai" },
  { id: "l2", name: "Marcus Chen", title: "Founder", company: "Loomly", email: "marcus@loomly.io" },
  { id: "l3", name: "Sofia Reyes", title: "VP Marketing", company: "Beacon", email: "sofia@beacon.co" },
  { id: "l4", name: "Daniel Park", title: "Demand Gen Lead", company: "Atlas", email: "daniel@atlas.com" },
  { id: "l5", name: "Aisha Khan", title: "Co-founder", company: "Pivotly", email: "aisha@pivotly.app" },
  { id: "l6", name: "Tom Bradley", title: "CMO", company: "Norther", email: "tom@norther.io" },
];

// Mock suppression list (emails/domains that opted out)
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

const TEMPLATES = [
  { id: "lite", name: "Lite prospecting", channels: ["LinkedIn"], desc: "Light-touch invite + 1 follow-up" },
  { id: "balanced", name: "Balanced outreach", channels: ["LinkedIn", "Email"], desc: "Connect, message, email follow-up" },
  { id: "intensive", name: "Intensive targeting", channels: ["LinkedIn", "Email"], desc: "Multi-touch across 14 days" },
  { id: "csuite", name: "C-Suite path", channels: ["LinkedIn"], desc: "Executive-grade slow sequence" },
  { id: "recruit", name: "Recruit talents", channels: ["LinkedIn"], desc: "Sourcing & follow-up cadence" },
  { id: "engage", name: "Engage with network", channels: ["LinkedIn"], desc: "Re-warm dormant connections" },
  { id: "founder", name: "Founder intro", channels: ["LinkedIn", "Email"], desc: "Short, founder-to-founder" },
  { id: "event", name: "Event follow-up", channels: ["Email"], desc: "Post-event nurture sequence" },
];

const STEP_PALETTE: { kind: StepKind; label: string; icon: any; tone: string }[] = [
  { kind: "view_profile", label: "View profile", icon: Eye, tone: "text-sky-500" },
  { kind: "like_post", label: "Like a post", icon: ThumbsUp, tone: "text-pink-500" },
  { kind: "follow", label: "Follow", icon: UserPlus, tone: "text-violet-500" },
  { kind: "send_invite", label: "Send invite", icon: UserCheck, tone: "text-indigo-500" },
  { kind: "message", label: "Send message", icon: Send, tone: "text-primary" },
  { kind: "email", label: "Send email", icon: Mail, tone: "text-orange-500" },
  { kind: "endorse", label: "Endorse skills", icon: Star, tone: "text-amber-500" },
  { kind: "delay", label: "Wait", icon: Clock, tone: "text-muted-foreground" },
  { kind: "condition", label: "Condition", icon: GitBranch, tone: "text-emerald-500" },
];

const DEFAULT_SEQUENCE: SeqStep[] = [
  { id: "s1", kind: "view_profile", label: "View profile" },
  { id: "s2", kind: "delay", delayDays: 1 },
  { id: "s3", kind: "send_invite", label: "Send invite", note: "Hi {{firstName}}, loved your recent post on {{topic}}." },
  { id: "s4", kind: "delay", delayDays: 3 },
  { id: "s5", kind: "message", label: "Send message", note: "Thanks for connecting! Quick thought…" },
  { id: "s6", kind: "end", label: "End of sequence" },
];

const TIMEZONES = [
  "UTC", "Europe/London", "Europe/Berlin", "Europe/Paris", "America/New_York",
  "America/Chicago", "America/Los_Angeles", "Asia/Kolkata", "Asia/Singapore",
  "Asia/Tokyo", "Australia/Sydney",
];

const LOCAL_STORAGE_KEY = "reachvo_campaign_wizard_draft";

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
  const [sourceStep, setSourceStep] = useState<1 | 2>(1);
  const [pickedSource, setPickedSource] = useState<string>("search");
  const [sourceUrl, setSourceUrl] = useState("");
  const [maxProfiles, setMaxProfiles] = useState<"max" | "custom">("max");
  const [customCount, setCustomCount] = useState(100);

  // Step 3 templates state
  const [templateId, setTemplateId] = useState<string | null>(null);

  // Step 4 sequence state
  const [sequence, setSequence] = useState<SeqStep[]>(DEFAULT_SEQUENCE);

  // Step 5 schedule settings state
  const [schedule, setSchedule] = useState<"now" | "later">("now");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [tz, setTz] = useState("UTC");
  const [trackOpens, setTrackOpens] = useState(true);
  const [trackClicks, setTrackClicks] = useState(true);

  // Load wizard cache from sessionStorage on mount
  useEffect(() => {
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
        toast.info("Restored campaign configuration draft from session cache");
      }
    } catch (e) {
      console.error("Failed to restore wizard cache", e);
    }
  }, [setValue]);

  // Save wizard state to sessionStorage when states change
  useEffect(() => {
    const draft = {
      name: nameVal,
      folder: folderVal,
      tags: tagsVal,
      leads,
      templateId,
      sequence,
      schedule,
      date,
      time,
      tz,
      trackOpens,
      trackClicks,
    };
    sessionStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(draft));
  }, [nameVal, folderVal, tagsVal, leads, templateId, sequence, schedule, date, time, tz, trackOpens, trackClicks]);

  function go(dir: 1 | -1) {
    const next = STEPS[Math.min(STEPS.length - 1, Math.max(0, idx + dir))];
    setStep(next.id);
  }

  function canAdvance() {
    if (step === "details") return nameVal.trim().length > 1;
    if (step === "leads") return leads.length > 0;
    if (step === "template") return templateId !== null;
    if (step === "sequence") return sequence.length > 1;
    return true;
  }

  async function handleLaunch() {
    setLoading(true);
    try {
      // 1. Create the campaign draft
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
        throw new Error(campaignJson.error || "Failed to create campaign draft");
      }
      const createdCampaignId = campaignJson.data.id;

      // 2. Fetch available campaign step types to map step kinds to step_type_id
      const resTypes = await fetch("/api/campaigns/steps/types");
      const typesJson = await resTypes.json();
      if (!resTypes.ok || !typesJson.success) {
        throw new Error("Failed to load step types");
      }
      const stepTypes = typesJson.data;

      // Map sequence steps to backend schema
      const mappedSteps = sequence.map((step, idx) => {
        let dbTypeName: string = step.kind;
        if (step.kind === "view_profile") dbTypeName = "linkedin_profile_visit";
        if (step.kind === "send_invite") dbTypeName = "linkedin_invitation";
        if (step.kind === "message") dbTypeName = "linkedin_message";
        if (step.kind === "follow") dbTypeName = "linkedin_follow";
        if (step.kind === "like_post") dbTypeName = "linkedin_post_reaction";
        if (step.kind === "endorse") dbTypeName = "linkedin_endorse_skills";
        if (step.kind === "delay") dbTypeName = "wait";

        const matchedType = stepTypes.find((t: any) => t.typeName === dbTypeName || t.typeName.includes(step.kind));
        const stepTypeId = matchedType ? matchedType.id : stepTypes[0]?.id;

        return {
          tempId: step.id,
          step_type_id: stepTypeId,
          delay_time: step.delayDays || 0,
          delay_unit: "days",
          config_data: {
            message: step.note || "",
            subject: step.kind === "email" ? "Outreach" : undefined
          }
        };
      });

      // 3. Save sequence steps
      const resSequence = await fetch(`/api/campaigns/${createdCampaignId}/save-sequence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steps: mappedSteps }),
      });
      const seqJson = await resSequence.json();
      if (!resSequence.ok || !seqJson.success) {
        throw new Error("Failed to save campaign sequence steps");
      }

      // 4. Assign leads (CSV or import leads list)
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

      // 5. Launch/Schedule the campaign
      const resLaunch = await fetch(`/api/campaigns/${createdCampaignId}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: schedule,
          date: date || undefined,
          timezone: tz,
        }),
      });
      const launchJson = await resLaunch.json();
      if (!resLaunch.ok || !launchJson.success) {
        throw new Error("Failed to launch campaign");
      }

      toast.success("Campaign launched successfully", {
        description: `${nameVal} • ${leads.length} prospects enrolled (audit logged)`,
      });
      sessionStorage.removeItem(LOCAL_STORAGE_KEY);
      router.push("/outreach/linkedin");
    } catch (err: any) {
      toast.error(err.message || "Failed to launch campaign");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveDraft() {
    setLoading(true);
    try {
      // 1. Create the campaign draft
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
        throw new Error(campaignJson.error || "Failed to create campaign draft");
      }
      const createdCampaignId = campaignJson.data.id;

      // 2. Fetch available campaign step types to map step kinds to step_type_id
      const resTypes = await fetch("/api/campaigns/steps/types");
      const typesJson = await resTypes.json();
      if (!resTypes.ok || !typesJson.success) {
        throw new Error("Failed to load step types");
      }
      const stepTypes = typesJson.data;

      // Map sequence steps to backend schema
      const mappedSteps = sequence.map((step, idx) => {
        let dbTypeName: string = step.kind;
        if (step.kind === "view_profile") dbTypeName = "linkedin_profile_visit";
        if (step.kind === "send_invite") dbTypeName = "linkedin_invitation";
        if (step.kind === "message") dbTypeName = "linkedin_message";
        if (step.kind === "follow") dbTypeName = "linkedin_follow";
        if (step.kind === "like_post") dbTypeName = "linkedin_post_reaction";
        if (step.kind === "endorse") dbTypeName = "linkedin_endorse_skills";
        if (step.kind === "delay") dbTypeName = "wait";

        const matchedType = stepTypes.find((t: any) => t.typeName === dbTypeName || t.typeName.includes(step.kind));
        const stepTypeId = matchedType ? matchedType.id : stepTypes[0]?.id;

        return {
          tempId: step.id,
          step_type_id: stepTypeId,
          delay_time: step.delayDays || 0,
          delay_unit: "days",
          config_data: {
            message: step.note || "",
            subject: step.kind === "email" ? "Outreach" : undefined
          }
        };
      });

      // 3. Save sequence steps
      const resSequence = await fetch(`/api/campaigns/${createdCampaignId}/save-sequence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steps: mappedSteps }),
      });
      const seqJson = await resSequence.json();
      if (!resSequence.ok || !seqJson.success) {
        throw new Error("Failed to save campaign sequence steps");
      }

      // 4. Assign leads (CSV or import leads list)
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

      toast.success("Draft campaign configuration saved");
      sessionStorage.removeItem(LOCAL_STORAGE_KEY);
      router.push("/outreach");
    } catch (err: any) {
      toast.error(err.message || "Failed to save draft campaign");
    } finally {
      setLoading(false);
    }
  }

  function handleCancelWizard() {
    sessionStorage.removeItem(LOCAL_STORAGE_KEY);
    router.push("/outreach");
  }

  function importSampleLeads(count: number) {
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

  function applyTemplate(id: string) {
    setTemplateId(id);
    setSequence(DEFAULT_SEQUENCE);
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
        <Button variant="ghost" size="icon" aria-label="Cancel" onClick={handleCancelWizard}>
          <X className="h-4 w-4" />
        </Button>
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
            <SequenceStep sequence={sequence} setSequence={setSequence} />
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
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" onClick={handleCancelWizard}>Cancel</Button>
        <div className="flex items-center gap-2">
          {idx > 0 && (
            <Button variant="outline" onClick={() => go(-1)}>
              <ChevronLeft className="mr-1 h-4 w-4" /> Back
            </Button>
          )}
          {idx < STEPS.length - 1 ? (
            <Button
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
                disabled={loading}
                onClick={handleSaveDraft}
              >
                Save as draft
              </Button>
              <Button 
                className="bg-gradient-primary text-primary-foreground" 
                disabled={loading}
                onClick={handleLaunch}
              >
                {loading ? "Launching..." : (
                  <>
                    <Sparkles className="mr-1 h-4 w-4" /> Launch campaign
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>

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
          importSampleLeads(count);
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

/* ---------------- Step 2 leads Component ---------------- */

function LeadsStep({ leads, setLeads, openSource }: { leads: Lead[]; setLeads: (v: Lead[]) => void; openSource: () => void }) {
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
                  onClick={() => setLeads(leads.filter((x) => x.id !== l.id))}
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

/* ---------------- Lead source dialog ---------------- */

function LeadSourceDialog(props: {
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
              <div className="space-y-4">
                <Label>Upload CSV File</Label>
                <div className="flex flex-col items-center justify-center border-2 border-dashed border-border/70 rounded-xl p-8 bg-muted/10 text-center">
                  <Upload className="h-10 w-10 text-muted-foreground mb-3" />
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const text = event.target?.result as string;
                          try {
                            const lines = text.split("\n");
                            if (lines.length < 2) {
                              toast.error("CSV file is empty or missing headers.");
                              return;
                            }
                            const headers = lines[0].toLowerCase().split(",").map(h => h.trim().replace(/^["']|["']$/g, ''));
                            const nameIdx = headers.indexOf("name");
                            const emailIdx = headers.indexOf("email");
                            const companyIdx = headers.indexOf("company");
                            const titleIdx = headers.indexOf("title");

                            if (nameIdx === -1) {
                              toast.error("CSV must contain a 'name' column.");
                              return;
                            }

                            const parsedLeads: Lead[] = [];
                            for (let i = 1; i < lines.length; i++) {
                              const line = lines[i].trim();
                              if (!line) continue;
                              
                              const values = line.split(",").map(v => v.trim().replace(/^["']|["']$/g, ''));
                              if (values[nameIdx]) {
                                parsedLeads.push({
                                  id: `csv-${Date.now()}-${i}`,
                                  name: values[nameIdx],
                                  email: emailIdx !== -1 ? values[emailIdx] : undefined,
                                  company: companyIdx !== -1 ? values[companyIdx] || "Unknown" : "Unknown",
                                  title: titleIdx !== -1 ? values[titleIdx] || "Prospect" : "Prospect",
                                });
                              }
                            }
                            if (parsedLeads.length === 0) {
                              toast.error("No valid leads found in CSV.");
                              return;
                            }
                            props.onCSVImport(parsedLeads);
                          } catch (err) {
                            toast.error("Failed to parse CSV file.");
                          }
                        };
                        reader.readAsText(file);
                      }
                    }}
                    className="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:opacity-90 cursor-pointer"
                  />
                  <p className="mt-3 text-xs text-muted-foreground">Expected headers (first row): name, email, company, title</p>
                </div>
              </div>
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
          {(stepNum === 1 || props.pickedSource !== "csv") && (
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

/* ---------------- Step 3: Templates Component ---------------- */

function TemplateStep({ templateId, onPick }: { templateId: string | null; onPick: (id: string) => void }) {
  const [tab, setTab] = useState<"pre" | "saved" | "custom">("pre");
  const [filter, setFilter] = useState<"all" | "generate" | "recruit" | "connect" | "engage">("all");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Sequence templates</h2>
          <p className="text-sm text-muted-foreground">Start from a proven sequence or build from scratch.</p>
        </div>
        <div className="inline-flex rounded-lg border border-border/60 bg-muted/30 p-1 text-sm">
          {(["pre", "saved", "custom"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn("rounded-md px-3 py-1.5 transition-colors", tab === t ? "bg-background shadow-sm font-medium" : "text-muted-foreground")}
            >
              {t === "pre" ? "Pre-built" : t === "saved" ? "Saved" : "Custom"}
            </button>
          ))}
        </div>
      </div>

      {tab === "pre" && (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All", icon: Layers },
              { id: "generate", label: "Generate leads", icon: Users },
              { id: "recruit", label: "Recruit talents", icon: Contact },
              { id: "connect", label: "Build connections", icon: UserPlus },
              { id: "engage", label: "Engage network", icon: Network },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id as typeof filter)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  filter === f.id ? "border-primary/60 bg-primary/10 text-primary" : "border-border/60 text-muted-foreground hover:text-foreground"
                )}
              >
                <f.icon className="h-3.5 w-3.5" />
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              onClick={() => onPick("custom")}
              className={cn(
                "group flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/70 bg-muted/10 p-6 text-center transition-colors hover:border-primary/60 hover:bg-primary/5",
                templateId === "custom" && "border-primary/60 bg-primary/5"
              )}
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-primary text-primary-foreground">
                <Plus className="h-5 w-5" />
              </span>
              <div className="text-sm font-semibold">Custom campaign</div>
              <div className="text-xs text-muted-foreground">Build your own from scratch</div>
            </button>

            {TEMPLATES.map((t) => {
              const active = templateId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onPick(t.id)}
                  className={cn(
                    "group flex flex-col rounded-xl border border-border/60 bg-card p-4 text-left transition-colors hover:border-primary/40",
                    active && "border-primary/70 ring-1 ring-primary/40"
                  )}
                >
                  <div className="mb-3 flex gap-1.5">
                    {t.channels.map((c) => (
                      <Badge
                        key={c}
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          c === "LinkedIn" ? "border-sky-500/40 text-sky-500" : "border-orange-500/40 text-orange-500"
                        )}
                      >
                        {c}
                      </Badge>
                    ))}
                  </div>
                  <MiniSequencePreview />
                  <div className="mt-3 text-sm font-semibold">{t.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{t.desc}</div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "saved" && (
        <div className="grid place-items-center rounded-xl border border-dashed border-border/70 py-16 text-center">
          <Star className="h-8 w-8 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold">No saved templates yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">Save a sequence you build to reuse it later.</p>
        </div>
      )}

      {tab === "custom" && (
        <button
          onClick={() => onPick("custom")}
          className="grid w-full place-items-center rounded-xl border-2 border-dashed border-border/70 bg-muted/10 py-16 text-center transition-colors hover:border-primary/60"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-primary text-primary-foreground">
            <Plus className="h-6 w-6" />
          </span>
          <div className="mt-3 text-sm font-semibold">Start a custom campaign</div>
          <div className="text-xs text-muted-foreground">A blank canvas to design your own sequence</div>
        </button>
      )}
    </div>
  );
}

function MiniSequencePreview() {
  return (
    <div className="flex h-24 flex-col items-center justify-center gap-1 rounded-lg bg-muted/40 p-2 w-full">
      {["bg-primary/70", "bg-primary/50", "bg-primary/30"].map((b, i) => (
        <div key={i} className="flex items-center gap-1">
          <span className={cn("h-1.5 w-12 rounded-full", b)} />
          {i < 2 && <span className="h-3 w-px bg-border" />}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Step 4: Sequence builder Component ---------------- */

function SequenceStep({ sequence, setSequence }: { sequence: SeqStep[]; setSequence: (v: SeqStep[]) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [adderAt, setAdderAt] = useState<number | null>(null);

  function addStep(at: number, kind: StepKind) {
    const meta = STEP_PALETTE.find((p) => p.kind === kind);
    const newStep: SeqStep = {
      id: `s_${Date.now()}`,
      kind,
      label: meta?.label,
      ...(kind === "delay" ? { delayDays: 2 } : {}),
    };
    const next = [...sequence];
    next.splice(at, 0, newStep);
    setSequence(next);
    setAdderAt(null);
  }

  function removeStep(id: string) {
    setSequence(sequence.filter((s) => s.id !== id));
    if (selected === id) setSelected(null);
  }

  function updateStep(id: string, patch: Partial<SeqStep>) {
    setSequence(sequence.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  const selectedStep = sequence.find((s) => s.id === selected) ?? null;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Sequence builder</h2>
        <p className="text-sm text-muted-foreground">
          Compose your outreach flow with steps, waits, and conditions. Click any node to edit.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Canvas */}
        <div className="relative overflow-hidden rounded-xl border border-border/60 bg-[radial-gradient(circle_at_1px_1px,theme(colors.border)_1px,transparent_0)] bg-[length:18px_18px] bg-muted/10 p-6 max-h-[500px] overflow-y-auto">
          <div className="mx-auto flex max-w-md flex-col items-stretch gap-0">
            <Inserter onClick={() => setAdderAt(0)} active={adderAt === 0} onPick={(k) => addStep(0, k)} />
            {sequence.map((s, i) => (
              <div key={s.id}>
                <SequenceNode
                  step={s}
                  selected={selected === s.id}
                  onClick={() => setSelected(s.id)}
                  onRemove={() => removeStep(s.id)}
                />
                <Inserter
                  onClick={() => setAdderAt(i + 1)}
                  active={adderAt === i + 1}
                  onPick={(k) => addStep(i + 1, k)}
                  hideLine={i === sequence.length - 1 && sequence[i].kind === "end"}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Inspector */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-border/60 p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Step library</div>
            <div className="grid grid-cols-3 gap-2">
              {STEP_PALETTE.map((p) => (
                <button
                  key={p.kind}
                  onClick={() => addStep(sequence.length - (sequence[sequence.length - 1]?.kind === "end" ? 1 : 0), p.kind)}
                  className="flex flex-col items-center gap-1 rounded-lg border border-border/60 bg-card p-2 text-center transition-colors hover:border-primary/40 hover:bg-muted/40"
                  title={`Add ${p.label}`}
                >
                  <p.icon className={cn("h-4 w-4", p.tone)} />
                  <span className="text-[10px] font-medium leading-tight">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 p-4">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Inspector</div>
            {!selectedStep ? (
              <p className="text-sm text-muted-foreground">Select a step on the canvas to edit it.</p>
            ) : selectedStep.kind === "delay" ? (
              <div className="space-y-2">
                <Label>Wait (days)</Label>
                <Input
                  type="number"
                  min={0}
                  max={60}
                  value={selectedStep.delayDays ?? 1}
                  onChange={(e) => updateStep(selectedStep.id, { delayDays: Number(e.target.value) })}
                />
              </div>
            ) : selectedStep.kind === "end" ? (
              <p className="text-sm text-muted-foreground">This marks the end of the sequence.</p>
            ) : (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Label</Label>
                  <Input
                    value={selectedStep.label ?? ""}
                    onChange={(e) => updateStep(selectedStep.id, { label: e.target.value })}
                  />
                </div>
                {(selectedStep.kind === "message" || selectedStep.kind === "email" || selectedStep.kind === "send_invite") && (
                  <div className="space-y-2">
                    <Label>Message body</Label>
                    <Textarea
                      rows={5}
                      placeholder="Hi {{firstName}}, …"
                      value={selectedStep.note ?? ""}
                      onChange={(e) => updateStep(selectedStep.id, { note: e.target.value })}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function SequenceNode({ step, selected, onClick, onRemove }: { step: SeqStep; selected: boolean; onClick: () => void; onRemove: () => void }) {
  const meta = STEP_PALETTE.find((p) => p.kind === step.kind);
  const isDelay = step.kind === "delay";
  const isEnd = step.kind === "end";

  if (isDelay) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "group mx-auto flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3 py-1 text-xs text-muted-foreground hover:border-primary/40 my-1",
          selected && "border-primary/60 text-primary"
        )}
      >
        <Clock className="h-3 w-3" />
        {step.delayDays ?? 1} day{(step.delayDays ?? 1) === 1 ? "" : "s"}
      </button>
    );
  }

  if (isEnd) {
    return (
      <div className="mx-auto inline-flex items-center gap-2 rounded-md border border-dashed border-border/70 px-3 py-2 text-xs text-muted-foreground my-1 bg-card">
        <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
        End of sequence
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-xl border border-border/60 bg-card px-3 py-2.5 shadow-sm transition-colors hover:border-primary/40 my-1",
        selected && "border-primary/60 ring-1 ring-primary/40"
      )}
    >
      <button type="button" onClick={onClick} className="flex flex-1 items-center gap-3 text-left">
        <span className={cn("grid h-7 w-7 place-items-center rounded-md bg-muted/60", meta?.tone)}>
          {meta && <meta.icon className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{step.label ?? meta?.label}</div>
          {step.note && <div className="truncate text-xs text-muted-foreground">{step.note}</div>}
        </div>
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove step"
        className="opacity-0 transition-opacity group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
      </button>
    </div>
  );
}

function Inserter({ onClick, active, onPick, hideLine }: { onClick: () => void; active: boolean; onPick: (k: StepKind) => void; hideLine?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      {!hideLine && <span className="h-3 w-px bg-border" />}
      {!active ? (
        <button
          type="button"
          onClick={onClick}
          aria-label="Insert step"
          className="grid h-6 w-6 place-items-center rounded-full border border-dashed border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      ) : (
        <div className="my-1 grid w-full grid-cols-3 gap-1 rounded-lg border border-border/60 bg-card p-2">
          {STEP_PALETTE.slice(0, 9).map((p) => (
            <button
              key={p.kind}
              onClick={() => onPick(p.kind)}
              className="flex flex-col items-center gap-1 rounded-md p-2 text-[10px] hover:bg-muted"
            >
              <p.icon className={cn("h-4 w-4", p.tone)} />
              <span className="leading-tight">{p.label}</span>
            </button>
          ))}
        </div>
      )}
      {!hideLine && <span className="h-3 w-px bg-border" />}
    </div>
  );
}

/* ---------------- Step 5: Settings Component ---------------- */

function SettingsStep(props: {
  schedule: "now" | "later";
  setSchedule: (v: "now" | "later") => void;
  date: string;
  setDate: (v: string) => void;
  time: string;
  setTime: (v: string) => void;
  tz: string;
  setTz: (v: string) => void;
  trackOpens: boolean;
  setTrackOpens: (v: boolean) => void;
  trackClicks: boolean;
  setTrackClicks: (v: boolean) => void;
  leadCount: number;
  name: string;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Schedule & launch</h2>
        <p className="text-sm text-muted-foreground">Choose when the campaign should start and how it tracks engagement.</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <button
          type="button"
          onClick={() => props.setSchedule("now")}
          className={cn(
            "rounded-xl border p-4 text-left transition-colors",
            props.schedule === "now" ? "border-primary/70 ring-1 ring-primary/30 bg-primary/5" : "border-border/60 hover:border-primary/40"
          )}
        >
          <Sparkles className="h-5 w-5 text-primary" />
          <div className="mt-2 text-sm font-semibold">Start now</div>
          <div className="text-xs text-muted-foreground">Begin sending as soon as you launch.</div>
        </button>
        <button
          type="button"
          onClick={() => props.setSchedule("later")}
          className={cn(
            "rounded-xl border p-4 text-left transition-colors",
            props.schedule === "later" ? "border-primary/70 ring-1 ring-primary/30 bg-primary/5" : "border-border/60 hover:border-primary/40"
          )}
        >
          <Calendar className="h-5 w-5 text-primary" />
          <div className="mt-2 text-sm font-semibold">Schedule for later</div>
          <div className="text-xs text-muted-foreground">Pick a start date, time, and timezone.</div>
        </button>
      </div>

      {props.schedule === "later" && (
        <div className="grid gap-4 rounded-xl border border-border/60 p-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>Date</Label>
            <Input type="date" value={props.date} onChange={(e) => props.setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Time</Label>
            <Input type="time" value={props.time} onChange={(e) => props.setTime(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Timezone</Label>
            <Select value={props.tz} onValueChange={props.setTz}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((t) => (
                  <SelectItem key={t} value={t}>
                    <span className="inline-flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5" /> {t}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-border/60 p-4">
        <div className="text-sm font-semibold">Tracking</div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm">Track email opens</div>
            <div className="text-xs text-muted-foreground">Adds a tracking pixel to outbound emails.</div>
          </div>
          <Switch checked={props.trackOpens} onCheckedChange={props.setTrackOpens} />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm">Track link clicks</div>
            <div className="text-xs text-muted-foreground">Rewrites links to capture click events.</div>
          </div>
          <Switch checked={props.trackClicks} onCheckedChange={props.setTrackClicks} />
        </div>
      </div>

      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-primary">Summary</div>
        <div className="mt-2 text-sm">
          <span className="font-semibold">{props.name || "Untitled campaign"}</span> · {props.leadCount} prospects ·{" "}
          {props.schedule === "now" ? "starts immediately" : `starts ${props.date || "—"} ${props.time} (${props.tz})`}
        </div>
      </div>
    </div>
  );
}
