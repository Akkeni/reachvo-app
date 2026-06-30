import {
  Eye,
  ThumbsUp,
  UserPlus,
  UserCheck,
  Send,
  Mail,
  Star,
  Clock,
  GitBranch,
  Trash2,
  Copy,
  MessageCircle,
  Phone,
  ListTodo,
  MessageSquare,
  Sparkles,
  Link,
  UserMinus,
  Calendar,
  MailOpen,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StepKind =
  | "email"
  | "whatsapp"
  | "sms"
  | "call"
  | "task"
  | "has_email"
  | "custom_condition"
  | "opened_email"
  | "clicked_link"
  | "unsubscribed"
  | "booked_meeting"
  | "has_phone"
  | "call_status"
  | "linkedin_message"
  | "linkedin_invitation"
  | "linkedin_follow"
  | "has_linkedin_url"
  | "is_first_degree"
  | "linkedin_accepted"
  | "linkedin_message_opened"
  | "linkedin_profile_visit"
  | "linkedin_post_reaction"
  | "linkedin_post_comment"
  | "linkedin_endorse_skills"
  | "linkedin_withdraw_invitation"
  | "linkedin_message_replied"
  | "linkedin_inmail"
  | "linkedin_sales_nav_message"
  | "delay"
  | "condition"
  | "end";

export type SeqStep = {
  id: string; // tempId
  kind: StepKind;
  label?: string;
  delayDays?: number;
  delayUnit?: "minutes" | "hours" | "days";
  note?: string;
  subject?: string;
  conditionType?: string;
  field?: string;
  operator?: string;
  value?: string;
  branch: "main" | "yes" | "no";
  parent_step_id: string | null;
  config_data?: Record<string, any>;
};

// Helper to check configuration completeness
export function isStepConfigComplete(step: SeqStep): boolean {
  if (step.kind === "email") {
    return !!step.config_data?.subject && !!step.config_data?.body;
  }
  if (step.kind === "linkedin_message") {
    return !!step.config_data?.message;
  }
  if (step.kind === "linkedin_invitation") {
    if (step.config_data?.include_note === false) return true;
    return !!step.config_data?.message;
  }
  if (step.kind === "sms" || step.kind === "whatsapp") {
    return !!step.config_data?.message;
  }
  if (step.kind === "condition" && step.conditionType === "custom_condition") {
    const field = step.config_data?.field;
    const operator = step.config_data?.operator;
    if (!field || !operator) return false;
    if (["empty", "not_empty"].includes(operator)) return true;
    return !!step.config_data?.value;
  }
  return true;
}

// Static visual defaults for mapping types
export const STEP_PALETTE: { kind: StepKind; label: string; icon: any; tone: string; color: string; bg: string }[] = [
  { kind: "email", label: "Send Email", icon: Mail, tone: "text-orange-500", color: "border-l-orange-500", bg: "bg-orange-500/10 text-orange-500" },
  { kind: "whatsapp", label: "WhatsApp Message", icon: MessageCircle, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "sms", label: "SMS Message", icon: Send, tone: "text-blue-500", color: "border-l-blue-500", bg: "bg-blue-500/10 text-blue-500" },
  { kind: "call", label: "Phone Call", icon: Phone, tone: "text-rose-500", color: "border-l-rose-500", bg: "bg-rose-500/10 text-rose-500" },
  { kind: "task", label: "Manual Task", icon: ListTodo, tone: "text-slate-500", color: "border-l-slate-500", bg: "bg-slate-500/10 text-slate-500" },
  { kind: "linkedin_message", label: "Send LinkedIn DM", icon: Send, tone: "text-primary", color: "border-l-primary", bg: "bg-primary/10 text-primary" },
  { kind: "linkedin_invitation", label: "Send Connection Request", icon: UserCheck, tone: "text-indigo-500", color: "border-l-indigo-500", bg: "bg-indigo-500/10 text-indigo-500" },
  { kind: "linkedin_follow", label: "Follow Profile", icon: UserPlus, tone: "text-violet-500", color: "border-l-violet-500", bg: "bg-violet-500/10 text-violet-500" },
  { kind: "linkedin_profile_visit", label: "Visit Profile", icon: Eye, tone: "text-sky-500", color: "border-l-sky-500", bg: "bg-sky-500/10 text-sky-500" },
  { kind: "linkedin_post_reaction", label: "React to Post", icon: ThumbsUp, tone: "text-pink-500", color: "border-l-pink-500", bg: "bg-pink-500/10 text-pink-500" },
  { kind: "linkedin_post_comment", label: "Comment on Post", icon: Sparkles, tone: "text-purple-500", color: "border-l-purple-500", bg: "bg-purple-500/10 text-purple-500" },
  { kind: "linkedin_endorse_skills", label: "Endorse Skills", icon: Star, tone: "text-amber-500", color: "border-l-amber-500", bg: "bg-amber-500/10 text-amber-500" },
  { kind: "linkedin_withdraw_invitation", label: "Withdraw Request", icon: Trash2, tone: "text-rose-500", color: "border-l-rose-500", bg: "bg-rose-500/10 text-rose-500" },
  { kind: "linkedin_inmail", label: "Send InMail", icon: MessageSquare, tone: "text-indigo-600", color: "border-l-indigo-600", bg: "bg-indigo-600/10 text-indigo-600" },
  { kind: "linkedin_sales_nav_message", label: "Send Sales Nav DM", icon: MessageSquare, tone: "text-blue-600", color: "border-l-blue-600", bg: "bg-blue-600/10 text-blue-600" },
  { kind: "condition", label: "Branch Condition", icon: GitBranch, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "has_email", label: "Has Email?", icon: Mail, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "has_phone", label: "Has Phone?", icon: Phone, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "has_linkedin_url", label: "Has LinkedIn URL?", icon: UserPlus, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "is_first_degree", label: "Is First Degree Connection?", icon: UserCheck, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "opened_email", label: "Opened Email?", icon: MailOpen, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "clicked_link", label: "Clicked Link?", icon: Link, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "unsubscribed", label: "Unsubscribed?", icon: UserMinus, tone: "text-red-500", color: "border-l-red-500", bg: "bg-red-500/10 text-red-500" },
  { kind: "booked_meeting", label: "Booked Meeting?", icon: Calendar, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "call_status", label: "Call Status?", icon: Phone, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "linkedin_accepted", label: "LinkedIn Accepted?", icon: UserCheck, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "linkedin_message_opened", label: "LinkedIn Msg Opened?", icon: Eye, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "linkedin_message_replied", label: "LinkedIn Msg Replied?", icon: MessageSquare, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
  { kind: "custom_condition", label: "Custom Rule?", icon: Sparkles, tone: "text-emerald-500", color: "border-l-emerald-500", bg: "bg-emerald-500/10 text-emerald-500" },
];

export function getVisualDetails(kind: StepKind) {
  const matched = STEP_PALETTE.find((p) => p.kind === kind);
  if (matched) return matched;

  // Fallback for all other condition type names
  return {
    kind,
    label: kind.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    icon: GitBranch,
    tone: "text-emerald-500",
    color: "border-l-emerald-500",
    bg: "bg-emerald-500/10 text-emerald-500",
  };
}

export function SequenceNode({
  step,
  selected,
  onClick,
  onRemove,
  onCopy,
}: {
  step: SeqStep;
  selected: boolean;
  onClick: () => void;
  onRemove: () => void;
  onCopy?: () => void;
}) {
  const meta = getVisualDetails(step.kind);
  const isComplete = isStepConfigComplete(step);

  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-xl border border-border/60 border-l-4 bg-card px-3 py-2.5 shadow-sm transition-all hover:shadow-md my-1 w-full max-w-[340px] cursor-pointer",
        meta.color,
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
      onClick={onClick}
    >
      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md", meta.bg)}>
        <meta.icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold flex items-center gap-1.5">
          {step.label || meta.label}
          {isComplete ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 animate-pulse" />
          )}
        </div>
        {!isComplete ? (
          <div className="truncate text-xs text-amber-600 dark:text-amber-400 font-semibold">Needs configuration</div>
        ) : step.note ? (
          <div className="truncate text-xs text-muted-foreground">{step.note}</div>
        ) : (
          <div className="truncate text-xs text-muted-foreground">Ready</div>
        )}
      </div>
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
        {onCopy && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCopy();
            }}
            title="Copy step"
          >
            <Copy className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title="Remove step"
        >
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
        </button>
      </div>
    </div>
  );
}

export function ConditionNode({
  node,
  selected,
  onSelect,
  onRemove,
}: {
  node: { id: string; kind: string; label: string; preview: string; conditionType?: string; config_data?: any };
  selected: boolean;
  onSelect: (id: string) => void;
  onRemove: () => void;
}) {
  const meta = getVisualDetails((node.conditionType || node.kind) as StepKind);
  const Icon = meta.icon;
  const isComplete = isStepConfigComplete({ ...node, branch: "main", parent_step_id: null } as any);

  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-xl border border-border/60 border-l-4 bg-card px-3 py-2.5 shadow-sm transition-all hover:shadow-md my-1 w-full max-w-[340px] cursor-pointer",
        meta.color,
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
      onClick={() => onSelect(node.id)}
    >
      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-md", meta.bg)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold flex items-center gap-1.5">
          {node.label}
          {isComplete ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 animate-pulse" />
          )}
        </div>
        {!isComplete ? (
          <div className="truncate text-xs text-amber-600 dark:text-amber-400 font-semibold">Needs configuration</div>
        ) : (
          <div className="truncate text-xs text-muted-foreground">{node.preview}</div>
        )}
      </div>
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title="Remove condition"
        >
          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
        </button>
      </div>
    </div>
  );
}

export const RECIPIENT_FIELDS = [
  { label: "Email", value: "email" },
  { label: "First Name", value: "first_name" },
  { label: "Last Name", value: "last_name" },
  { label: "LinkedIn URL", value: "linkedin_url" },
  { label: "Company", value: "company" },
  { label: "Job Title", value: "title" },
  { label: "Phone", value: "phone_number" },
  { label: "Location", value: "location" },
];

export const CONDITION_OPERATORS = [
  { label: "is equal to", value: "equal" },
  { label: "is not equal to", value: "not_equal" },
  { label: "contains", value: "contains" },
  { label: "is empty", value: "empty" },
  { label: "is not empty", value: "not_empty" },
];

export function Branch({ label, tone, children }: { label: string; tone: "success" | "danger"; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center w-full">
      <Badge
        variant="outline"
        className={cn(
          "mb-1 text-[10px] font-bold select-none",
          tone === "success" ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600" : "border-red-500/40 bg-red-500/10 text-red-600"
        )}
      >
        {label}
      </Badge>
      {children}
    </div>
  );
}

export function Connector() {
  return (
    <div className="relative flex h-6 w-px items-center justify-center bg-border my-1 select-none">
      <span className="pointer-events-none absolute bottom-0 h-1.5 w-1.5 -translate-x-1/2 left-1/2 rotate-45 border-b border-r border-border" />
    </div>
  );
}
