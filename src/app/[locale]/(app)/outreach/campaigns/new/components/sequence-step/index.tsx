"use client";

import { useState, useEffect, useRef } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Move,
  MousePointer,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  StepKind,
  SeqStep,
  getVisualDetails,
  RECIPIENT_FIELDS,
  CONDITION_OPERATORS,
} from "./node-types";
import { RenderSequenceFlow } from "./canvas-flow";
import { PersonalizationDropdown, RecordingTriggerMenu } from "./dropdown-menus";
import { CustomRichTextEditor } from "./rich-text-editor";
import { MediaRecordingHUD } from "./recording-hud";

import {
  findStep,
  removeStep,
  updateStep,
  copyStep,
  isDescendant,
  insertStepAt,
  flattenStepTree,
} from "./helpers";

import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";


if (typeof window !== "undefined" && window.performance && window.performance.measure) {
  const originalMeasure = window.performance.measure;
  window.performance.measure = function (
    measureName: string,
    startMark?: string | PerformanceMeasureOptions,
    endMark?: string
  ): any {
    try {
      return originalMeasure.call(window.performance, measureName, startMark as any, endMark);
    } catch (e) {
      // Suppress Next.js Turbopack HMR timing crashes
    }
  };
}


function generateStepId() {
  return `s_${Date.now()}`;
}

export function SequenceStep({
  sequence,
  setSequence,
  stepTypes: initialStepTypes = [],
}: {
  sequence: SeqStep[];
  setSequence: (v: SeqStep[]) => void;
  stepTypes?: any[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeSelectorTab, setActiveSelectorTab] = useState<"steps" | "conditions">("steps");

  // Connected Accounts
  const [emailsList, setEmailsList] = useState<{ id: string; email: string }[]>([]);
  const [linkedinList, setLinkedinList] = useState<{ id: string; fullName: string }[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState<boolean>(false);

  // Native Recording HUD State
  const MAX_RECORDING_SECONDS = 15;
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [recordingType, setRecordingType] = useState<"audio" | "video" | "screen" | null>(null);
  const [recordingTime, setRecordingTime] = useState<number>(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [streamRef, setStreamRef] = useState<MediaStream | null>(null);
  // Hold a ref to chunks so onstop can always see the latest array
  const recordingChunksRef = useRef<Blob[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    async function loadAccounts() {
      setLoadingAccounts(true);
      try {
        const [resEmail, resLinkedin] = await Promise.all([
          fetch("/api/connections/email").then((r) => r.json()),
          fetch("/api/connections/linkedin").then((r) => r.json()),
        ]);
        if (resEmail && resEmail.success) {
          setEmailsList(resEmail.data || []);
        }
        if (resLinkedin && resLinkedin.success) {
          setLinkedinList(resLinkedin.data || []);
        }
      } catch (err) {
        console.error("Failed to load connections accounts:", err);
      } finally {
        setLoadingAccounts(false);
      }
    }
    loadAccounts();
  }, []);

  // Tick timer only when actively recording (not paused)
  useEffect(() => {
    let interval: any = null;
    if (isRecording && !isPaused) {
      interval = setInterval(() => {
        setRecordingTime((t) => {
          const next = t + 1;
          if (next >= MAX_RECORDING_SECONDS) {
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
              mediaRecorderRef.current.stop();
              toast.info("Max recording time reached.");
            }
            clearInterval(interval);
            return MAX_RECORDING_SECONDS;
          }
          return next;
        });
      }, 1000);
    }
    if (!isRecording) {
      setRecordingTime(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording, isPaused]);

  async function handleStartRecording(type: "audio" | "video" | "screen") {
    try {
      // Request mic permission first for audio/video
      if (type === "audio") {
        const perm = await navigator.permissions.query({ name: "microphone" as PermissionName });
        if (perm.state === "denied") {
          toast.error("Microphone access denied. Please allow microphone access in your browser settings.");
          return;
        }
      }

      let stream: MediaStream;
      if (type === "audio") {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } else if (type === "video") {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      } else {
        stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
      }

      recordingChunksRef.current = [];

      // Pick best available MIME type for smaller file size
      const mimeType = type === "audio"
        ? (MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm")
        : (MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm");

      const recorder = new MediaRecorder(stream, { mimeType });

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordingChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const chunks = recordingChunksRef.current;
        if (chunks.length === 0) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        const blob = new Blob(chunks, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const ext = type === "audio" ? "webm" : "webm";
          const name = `${type}_recording_${Date.now()}.${ext}`;
          const step = sequence.find((s) => s.id === selectedId);
          if (step) {
            const MAX_FILE_BYTES = 10 * 1024 * 1024;   // 10 MB per file
            const MAX_TOTAL_BYTES = 25 * 1024 * 1024;  // 25 MB total

            const currentAttachments = step.config_data?.attachments || [];
            const currentTotal = currentAttachments.reduce(
              (sum: number, a: any) => sum + (a.size || 0), 0
            );

            if (blob.size > MAX_FILE_BYTES) {
              toast.error(
                `Recording is ${(blob.size / 1024 / 1024).toFixed(1)} MB — exceeds the 10 MB per-file limit. Please record a shorter clip.`
              );
              return;
            }

            if (currentTotal + blob.size > MAX_TOTAL_BYTES) {
              const remainingMB = ((MAX_TOTAL_BYTES - currentTotal) / 1024 / 1024).toFixed(1);
              toast.error(
                `Recording would exceed the 25 MB total attachment limit. You have ${remainingMB} MB remaining.`
              );
              return;
            }

            const newAttachment = { name, data: base64data, size: blob.size, type: blob.type };
            handleUpdateStepConfig(step.id, "attachments", [...currentAttachments, newAttachment]);
            toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} recording saved (${(blob.size / 1024 / 1024).toFixed(2)} MB)`);
          } else {
            toast.error("No step selected to attach recording. Please select a step first.");
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((track) => track.stop());

        setIsRecording(false);
        setIsPaused(false);
        setRecordingType(null);
      };

      mediaRecorderRef.current = recorder;
      setStreamRef(stream);
      setIsPaused(false);
      setIsRecording(true);
      setRecordingType(type);
      // Collect data every 250ms for lower memory usage
      recorder.start(250);
      toast.info(`🎙️ Recording started — ${MAX_RECORDING_SECONDS}s max`);

    } catch (err: any) {
      console.error(err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        toast.error("Microphone permission denied. Please allow access in your browser settings.");
      } else {
        toast.error(`Recording failed: ${err.message || "Browser not supported."}`);
      }
    }
  }

  function handleStopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      setIsRecording(false);
      setIsPaused(false);
      setRecordingType(null);
    }
  }

  function handlePauseRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
    }
  }

  function handleResumeRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "paused") {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
    }
  }

  function handleCancelRecording() {
    recordingChunksRef.current = []; // discard chunks so onstop saves nothing
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      // Override onstop to skip saving
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    if (streamRef) {
      streamRef.getTracks().forEach((track) => track.stop());
    }
    setIsRecording(false);
    setIsPaused(false);
    setRecordingType(null);
    toast.info("Recording discarded.");
  }

  function handleUpdateStepConfig(stepId: string, fieldName: string, value: any) {
    const step = sequence.find((s) => s.id === stepId);
    if (!step) return;
    const currentConfig = step.config_data || {};
    const updatedConfig = {
      ...currentConfig,
      [fieldName]: value,
    };
    handleUpdateStep(stepId, {
      config_data: updatedConfig,
    });
  }

  // Zoom, Pan, Maximize state
  const [zoom, setZoom] = useState<number>(1.0);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isPanningMode, setIsPanningMode] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Collapse fullscreen mode when Escape is pressed
  useEffect(() => {
    if (!isExpanded) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
      }
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isExpanded]);

  // Resizable inspector sidebar state
  const [inspectorWidth, setInspectorWidth] = useState<number>(460);
  const [isResizing, setIsResizing] = useState<boolean>(false);

  const handleMouseDownResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = inspectorWidth;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      // Since inspector is on the right, moving left (negative delta) increases its width
      const newWidth = startWidth - deltaX;
      // Constraint inspector width between 320px and 700px
      setInspectorWidth(Math.max(320, Math.min(700, newWidth)));
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "col-resize";
  };

  // Step selector dialog state
  const [isAddStepOpen, setIsAddStepOpen] = useState<boolean>(false);
  const [branchConfig, setBranchConfig] = useState<{
    parentId: string | null;
    branch: "main" | "yes" | "no";
  } | null>(null);
  const [insertBeforeId, setInsertBeforeId] = useState<string | null>(null);

  // ── Self-fetch step types (like Skoop's fetchCampaignStepTypes in CampaignContext) ──
  // The user is always authenticated when on this page; session cookies are sent automatically.
  // We accept initialStepTypes from the parent as a fast-path, but also fetch ourselves
  // so the dialog always has data regardless of parent timing.
  const [stepTypes, setStepTypes] = useState<any[]>(initialStepTypes);
  const [stepTypesLoading, setStepTypesLoading] = useState(initialStepTypes.length === 0);

  useEffect(() => {
    if (initialStepTypes.length > 0) {
      const timer = setTimeout(() => {
        setStepTypes(initialStepTypes);
        setStepTypesLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }
    // Fetch from API — session cookie is automatically included by the browser
    async function fetchStepTypes() {
      try {
        const res = await fetch("/api/campaigns/steps/types");
        const json = await res.json();
        if (res.ok && json.success) {
          setStepTypes(json.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch campaign step types:", err);
      } finally {
        setStepTypesLoading(false);
      }
    }
    fetchStepTypes();
  }, [initialStepTypes]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // ── Group step types by category (mirrors Skoop StepSelector.js lines 97-126) ──
  const automaticSteps = stepTypes.filter((s) => s.category === "Automatic Steps" && s.typeName !== "wait" && s.typeName !== "delay");
  const emailMsgSteps = automaticSteps
    .filter((s) => ["email", "whatsapp", "sms"].includes(s.typeName))
    .sort((a, b) => ["email", "whatsapp", "sms"].indexOf(a.typeName) - ["email", "whatsapp", "sms"].indexOf(b.typeName));
  const linkedInOrder = [
    "linkedin_message", "linkedin_invitation", "linkedin_follow",
    "linkedin_profile_visit", "linkedin_post_reaction", "linkedin_post_comment",
    "linkedin_endorse_skills", "linkedin_withdraw_invitation",
    "linkedin_inmail", "linkedin_sales_nav_message",
  ];
  const linkedInSteps = automaticSteps
    .filter((s) => s.typeName.startsWith("linkedin_"))
    .sort((a, b) => linkedInOrder.indexOf(a.typeName) - linkedInOrder.indexOf(b.typeName));
  const manualSteps = stepTypes.filter((s) => s.category === "Manual execution");
  const conditionSteps = stepTypes.filter((s) => s.category === "Conditions");

  const recipientInfoConditions = conditionSteps.filter((s) =>
    ["has_email", "has_linkedin_url", "is_first_degree", "custom_condition"].includes(s.typeName)
  );
  const recipientActionConditions = conditionSteps.filter((s) =>
    [
      "opened_email",
      "clicked_link",
      "unsubscribed",
      "linkedin_accepted",
      "linkedin_message_opened",
      "linkedin_message_replied",
    ].includes(s.typeName)
  );
  const callSmsConditions = conditionSteps.filter((s) =>
    ["has_phone", "call_status"].includes(s.typeName)
  );

  const selectedStep = findStep(sequence, selectedId);


  // Zoom in
  function handleZoomIn() {
    setZoom((z) => Math.min(1.5, z + 0.1));
  }

  // Zoom out
  function handleZoomOut() {
    setZoom((z) => Math.max(0.5, z - 0.1));
  }

  // Reset zoom & pan
  function handleFit() {
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
  }

  // Mouse pan handlers
  function handleMouseDown(e: React.MouseEvent) {
    if (!isPanningMode) return;
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest(".sortable-step-node") ||
      target.closest("[role='dialog']")
    ) {
      return;
    }
    setIsPanning(true);
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!isPanning) return;
    setPanX(e.clientX - dragStart.x);
    setPanY(e.clientY - dragStart.y);
  }

  function handleMouseUp() {
    setIsPanning(false);
  }

  // Handle wheel scrolling to pan the canvas (and zoom if Ctrl is held)
  function handleWheel(e: React.WheelEvent) {
    if (e.ctrlKey) {
      e.preventDefault();
      const zoomFactor = 0.05;
      if (e.deltaY < 0) {
        setZoom((z) => Math.min(1.5, z + zoomFactor));
      } else {
        setZoom((z) => Math.max(0.5, z - zoomFactor));
      }
    } else {
      setPanX((x) => x - e.deltaX);
      setPanY((y) => y - e.deltaY);
    }
  }

  // Trigger modal when user clicks '+' insertion point
  function openAddStepModal(
    parentId: string | null,
    branch: "main" | "yes" | "no",
    insertBeforeId: string | null = null
  ) {
    setBranchConfig({ parentId, branch });
    setInsertBeforeId(insertBeforeId);
    setIsAddStepOpen(true);
  }

  // Insert step from Selector modal
  function selectNewStepKind(
    kind: StepKind,
    stepTypeId: string,
    displayName: string,
    category: string
  ) {
    if (!branchConfig) return;
    const isConditionCategory = category === "Conditions";
    const newStep: SeqStep = {
      id: generateStepId(),
      kind: isConditionCategory ? "condition" : kind,
      label: displayName,
      branch: branchConfig.branch,
      parent_step_id: branchConfig.parentId,
      ...(kind === "delay" ? { delayDays: 2 } : {}),
      ...(isConditionCategory ? { conditionType: kind } : {}),
    };

    const nextSequence = insertStepAt(
      sequence,
      newStep,
      branchConfig.parentId,
      branchConfig.branch,
      insertBeforeId
    );
    setSequence(nextSequence);
    setIsAddStepOpen(false);
    setBranchConfig(null);
    setInsertBeforeId(null);
  }

  // Copy step
  function handleCopyStep(id: string) {
    setSequence(copyStep(sequence, id));
  }

  // Delete step
  function handleDeleteStep(id: string) {
    setSequence(removeStep(sequence, id));
    if (selectedId === id) setSelectedId(null);
  }

  // Update step configuration fields
  function handleUpdateStep(id: string, patch: Partial<SeqStep>) {
    setSequence(updateStep(sequence, id, patch));
  }

  // Drag and drop sorting handle
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeStep = sequence.find((s) => s.id === activeId);
    const overStep = sequence.find((s) => s.id === overId);
    if (!activeStep || !overStep) return;

    // Prevent cycles: dragging parent step onto one of its descendant steps,
    // EXCEPT when they are adjacent (immediate parent/child relation) which is a simple swap.
    if (isDescendant(sequence, overId, activeId) && overStep.parent_step_id !== activeId) {
      return;
    }

    // Role-swap parent connections with safety checks to prevent self-reference loops
    const updated = sequence.map((s) => {
      if (s.id === activeId) {
        let newParentId = overStep.parent_step_id;
        const newBranch = overStep.branch;

        if (newParentId === activeId) {
          newParentId = overId;
        }

        return {
          ...s,
          parent_step_id: newParentId,
          branch: newBranch,
        };
      }
      if (s.id === overId) {
        let newParentId = activeStep.parent_step_id;
        const newBranch = activeStep.branch;

        if (newParentId === overId) {
          newParentId = activeId;
        }

        return {
          ...s,
          parent_step_id: newParentId,
          branch: newBranch,
        };
      }
      return s;
    });

    const oldIndex = updated.findIndex((s) => s.id === activeId);
    const newIndex = updated.findIndex((s) => s.id === overId);

    if (oldIndex !== -1 && newIndex !== -1) {
      setSequence(arrayMove(updated, oldIndex, newIndex));
    }
  }

  function renderDynamicFields(step: SeqStep) {
    const stepType = stepTypes.find(
      (t) => t.typeName === (step.kind === "condition" ? step.conditionType : step.kind)
    );
    const fields = stepType?.fieldsSchema || [];

    if (fields.length === 0) {
      const meta = getVisualDetails(step.kind);
      const Icon = meta.icon;
      return (
        <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-xs text-muted-foreground mt-2 leading-relaxed">
          <div className="flex items-center gap-2 mb-2">
            <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-md", meta.bg)}>
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="font-bold text-foreground text-sm">
              {stepType?.displayName || step.label || "Step Info"}
            </span>
          </div>
          <p>{stepType?.description || "This step runs automatically in the background without custom template fields."}</p>
        </div>
      );
    }

    return (
      <div className="space-y-4 pt-2 border-t border-border/40">
        {fields.map((field: any) => {
          const val = step.config_data?.[field.name] ?? field.default ?? "";

          return (
            <div key={field.name} className="space-y-1.5">
              <Label className="text-sm font-semibold flex justify-between items-center text-foreground">
                <span>
                  {field.label}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </span>
              </Label>

              {renderFieldInput(step, field, val)}
            </div>
          );
        })}
      </div>
    );
  }

  function renderFieldInput(step: SeqStep, field: any, val: any) {
    switch (field.type) {
      case "select": {
        if (field.name === "sender_id") {
          const isLinkedIn = step.kind.startsWith("linkedin_");
          const list = isLinkedIn ? linkedinList : emailsList;
          const listEmpty = list.length === 0;

          return (
            <div className="space-y-1">
              <Select
                value={val}
                onValueChange={(value) => {
                  if (value === "connect-account") {
                    window.location.href = "/settings/accounts";
                    return;
                  }
                  handleUpdateStepConfig(step.id, field.name, value);
                }}
              >
                <SelectTrigger className="w-full h-11 text-sm px-4 text-foreground">
                  <SelectValue placeholder={isLinkedIn ? "Select LinkedIn connection" : "Select Email connection"} />
                </SelectTrigger>
                <SelectContent>
                  {list.map((acc: any) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {isLinkedIn ? acc.fullName : acc.email}
                    </SelectItem>
                  ))}
                  <SelectItem 
                    value="connect-account" 
                    className="text-primary focus:bg-primary/5 focus:text-primary font-semibold cursor-pointer mt-1 border-t border-border/40 pt-2"
                  >
                    + Connect account
                  </SelectItem>
                </SelectContent>
              </Select>
              {listEmpty && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  No connected accounts. <a href="/settings/accounts" className="underline font-semibold hover:text-primary">Connect account</a>
                </p>
              )}
            </div>
          );
        }

        if (step.conditionType === "custom_condition" && field.name === "field") {
          return (
            <Select
              value={val || "email"}
              onValueChange={(value) => {
                handleUpdateStepConfig(step.id, field.name, value);
                const op = step.config_data?.operator || "not_empty";
                const fieldLabel = RECIPIENT_FIELDS.find(f => f.value === value)?.label || value;
                const opLabel = CONDITION_OPERATORS.find(o => o.value === op)?.label || op;
                const valueStr = ["equal", "not_equal", "contains"].includes(op) ? ` "${step.config_data?.value || ""}"` : "";
                handleUpdateStep(step.id, { label: `If recipient ${fieldLabel} ${opLabel}${valueStr}` });
              }}
            >
              <SelectTrigger className="w-full h-11 text-sm px-4 text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RECIPIENT_FIELDS.map(f => (
                  <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        }

        if (step.conditionType === "custom_condition" && field.name === "operator") {
          return (
            <Select
              value={val || "not_empty"}
              onValueChange={(value) => {
                handleUpdateStepConfig(step.id, field.name, value);
                const fld = step.config_data?.field || "email";
                const fieldLabel = RECIPIENT_FIELDS.find(f => f.value === fld)?.label || fld;
                const opLabel = CONDITION_OPERATORS.find(o => o.value === value)?.label || value;
                const valueStr = ["equal", "not_equal", "contains"].includes(value) ? ` "${step.config_data?.value || ""}"` : "";
                handleUpdateStep(step.id, { label: `If recipient ${fieldLabel} ${opLabel}${valueStr}` });
              }}
            >
              <SelectTrigger className="w-full h-11 text-sm px-4 text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONDITION_OPERATORS.map(op => (
                  <SelectItem key={op.value} value={op.value}>{op.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        }

        const opts = field.options || [];
        return (
          <Select
            value={val}
            onValueChange={(value) => handleUpdateStepConfig(step.id, field.name, value)}
          >
            <SelectTrigger className="w-full h-11 text-sm px-4 text-foreground">
              <SelectValue placeholder={`Select ${field.label}`} />
            </SelectTrigger>
            <SelectContent>
              {opts.map((opt: any) => {
                const oVal = typeof opt === "object" ? opt.value : opt;
                const oLabel = typeof opt === "object" ? opt.label : opt;
                return (
                  <SelectItem key={oVal} value={oVal}>
                    {oLabel}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        );
      }

      case "textarea": {
        const isLinkedinInvite = step.kind === "linkedin_invitation";
        const charLimit = 200;
        const charCount = typeof val === "string" ? val.length : 0;
        const overLimit = charCount > charLimit;

        return (
          <div className="space-y-1.5">
            {isLinkedinInvite && (
              <div className="flex items-center gap-2 mb-2">
                <input
                  type="checkbox"
                  id={`include-note-${step.id}`}
                  checked={step.config_data?.include_note !== false}
                  onChange={(e) => handleUpdateStepConfig(step.id, "include_note", e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
                <Label htmlFor={`include-note-${step.id}`} className="text-xs font-semibold cursor-pointer text-foreground">
                  Include a personal note
                </Label>
              </div>
            )}

            {(!isLinkedinInvite || step.config_data?.include_note !== false) && (
              <>
                <Textarea
                  rows={6}
                  value={val}
                  onChange={(e) => handleUpdateStepConfig(step.id, field.name, e.target.value)}
                  className={cn(
                    "text-sm p-4 min-h-[120px] focus-visible:ring-1 text-foreground",
                    overLimit && "border-destructive focus-visible:ring-destructive focus-visible:border-destructive"
                  )}
                  placeholder={field.placeholder || "Enter message..."}
                />
                <div className="flex justify-between items-center mt-1">
                  <div className="flex gap-2">
                    <PersonalizationDropdown
                      onSelect={(tag) => {
                        handleUpdateStepConfig(step.id, field.name, (val + tag));
                      }}
                    />
                    <RecordingTriggerMenu onStartRecording={handleStartRecording} />
                  </div>

                  {isLinkedinInvite && (
                    <span className={cn("text-xs font-medium", overLimit ? "text-destructive" : "text-muted-foreground")}>
                      {charCount} / {charLimit}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        );
      }

      case "rich_text": {
        return (
          <CustomRichTextEditor
            value={val}
            onChange={(html) => handleUpdateStepConfig(step.id, field.name, html)}
            attachments={step.config_data?.attachments || []}
            onUpdateAttachments={(files) => handleUpdateStepConfig(step.id, "attachments", files)}
            onStartRecording={handleStartRecording}
          />
        );
      }

      case "number": {
        return (
          <Input
            type="number"
            value={val}
            onChange={(e) => handleUpdateStepConfig(step.id, field.name, Number(e.target.value))}
            className="h-11 text-sm px-4 text-foreground"
          />
        );
      }

      case "time": {
        return (
          <Input
            type="time"
            value={val}
            onChange={(e) => handleUpdateStepConfig(step.id, field.name, e.target.value)}
            className="h-11 text-sm px-4 text-foreground"
          />
        );
      }

      case "text":
      default: {
        const isCustomValue = step.conditionType === "custom_condition" && field.name === "value";

        return (
          <div className="space-y-1">
            <Input
              type="text"
              value={val}
              onChange={(e) => {
                const value = e.target.value;
                handleUpdateStepConfig(step.id, field.name, value);
                if (isCustomValue) {
                  const fld = step.config_data?.field || "email";
                  const op = step.config_data?.operator || "equal";
                  const fieldLabel = RECIPIENT_FIELDS.find(f => f.value === fld)?.label || fld;
                  const opLabel = CONDITION_OPERATORS.find(o => o.value === op)?.label || op;
                  handleUpdateStep(step.id, { label: `If recipient ${fieldLabel} ${opLabel} "${value}"` });
                }
              }}
              className="h-11 text-sm px-4 text-foreground"
              placeholder={field.placeholder || ""}
            />
            {field.name === "subject" && (
              <div className="flex gap-2 mt-1">
                <PersonalizationDropdown
                  onSelect={(tag) => {
                    handleUpdateStepConfig(step.id, field.name, (val + tag));
                  }}
                />
              </div>
            )}
          </div>
        );
      }
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Sequence builder</h2>
        <p className="text-sm text-muted-foreground">
          Compose your outreach flow with steps, waits, and conditions. Click any node to edit.
        </p>
      </div>

      <div
        className={cn(
          "transition-all duration-300 gap-5 lg:flex lg:flex-row lg:items-stretch w-full",
          isExpanded
            ? "fixed inset-0 z-50 bg-background p-6 h-screen overflow-hidden"
            : ""
        )}
      >
        {/* Canvas Area */}
        <div
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className={cn(
            "relative overflow-hidden rounded-xl border border-border/60 bg-muted/10 p-6 min-h-[500px] flex items-start justify-center flex-1 min-w-0 w-full",
            isPanningMode ? "cursor-grab active:cursor-grabbing" : "",
            isExpanded ? "h-full" : "h-[600px]"
          )}
          style={{
            backgroundImage: "radial-gradient(circle, hsl(var(--border)) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div
            className="transition-transform duration-75 origin-top flex flex-col items-center select-none"
            style={{
              transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            }}
          >
            <div className="mb-0 rounded-full bg-emerald-500 px-5 py-1.5 text-xs font-semibold text-white shadow-sm flex items-center gap-1.5 select-none">
              Start
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
              modifiers={[restrictToVerticalAxis]}
            >
              <SortableContext
                items={flattenStepTree(sequence).map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <RenderSequenceFlow
                  steps={sequence}
                  parentId={null}
                  branch="main"
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onRemove={handleDeleteStep}
                  onAddStep={openAddStepModal}
                  onCopy={handleCopyStep}
                />
              </SortableContext>
            </DndContext>

            <div className="mx-auto inline-flex items-center gap-2 rounded-md border border-dashed border-border/70 px-3 py-2 text-xs text-muted-foreground my-1 bg-card select-none">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/60" />
              End of sequence
            </div>
          </div>

          {/* Canvas Floating Toolbar */}
          <div className="pointer-events-auto absolute top-4 right-4 flex flex-row rounded-md border border-border/60 bg-background shadow-md hover:shadow-lg transition-shadow duration-300 z-20 animate-float">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none rounded-l-md"
              onClick={handleZoomIn}
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none"
              onClick={handleZoomOut}
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-8 w-8 rounded-none",
                isPanningMode && "bg-primary/10 text-primary"
              )}
              onClick={() => setIsPanningMode(!isPanningMode)}
              title="Toggle Pan Mode"
            >
              {isPanningMode ? <MousePointer className="h-4 w-4" /> : <Move className="h-4 w-4" />}
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none"
              onClick={handleFit}
              title="Recenter"
            >
              <Target className="h-4 w-4" />
            </Button>
            <div className="w-px h-8 bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-none rounded-r-md"
              onClick={() => setIsExpanded(!isExpanded)}
              title="Toggle Fullscreen"
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Resizable Divider */}
        <div
          onMouseDown={handleMouseDownResize}
          className={cn(
            "hidden lg:flex w-0.5 hover:w-2 bg-border/40 hover:bg-primary/50 cursor-col-resize transition-all self-stretch items-center justify-center relative select-none rounded z-10 mx-[-7.5px]",
            isResizing && "bg-primary/60 w-2"
          )}
          title="Drag to resize inspector"
        >
          <div className="absolute flex flex-col gap-1 items-center justify-center">
            <span className="w-1 h-1 rounded-full bg-muted-foreground/60" />
            <span className="w-1 h-1 rounded-full bg-muted-foreground/60" />
            <span className="w-1 h-1 rounded-full bg-muted-foreground/60" />
          </div>
        </div>

        {/* Inspector Sidebar */}
        <aside
          className={cn("space-y-4 shrink-0", isExpanded ? "h-full overflow-hidden" : "h-[600px]")}
          style={{ width: inspectorWidth }}
        >
          <div
            className={cn(
              "rounded-xl border border-border/60 p-5 bg-background shadow-sm flex flex-col h-full"
            )}
          >
            <div className="mb-4 text-xs font-bold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5 border-b border-border/50 pb-2 shrink-0">
              <span>Inspector</span>
            </div>
            {!selectedStep ? (
              <p className="text-sm text-muted-foreground">Select a step on the canvas to edit it.</p>
            ) : (
              <div className="space-y-4 flex-1 overflow-y-auto pl-3 pr-3">
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-foreground">Label</Label>
                  <Input
                    className="h-11 text-sm px-4 text-foreground"
                    value={selectedStep.label ?? ""}
                    onChange={(e) => handleUpdateStep(selectedStep.id, { label: e.target.value })}
                  />
                </div>

                {selectedStep.kind !== "condition" && (
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-foreground">Wait Time</Label>
                    <div className="grid grid-cols-[1fr_120px] gap-2">
                      <Input
                        type="number"
                        min={0}
                        max={60}
                        className="h-11 text-sm px-4 text-foreground"
                        value={selectedStep.delayDays ?? 0}
                        onChange={(e) => handleUpdateStep(selectedStep.id, { delayDays: Number(e.target.value) })}
                      />
                      <Select
                        value={selectedStep.delayUnit || "days"}
                        onValueChange={(val: "minutes" | "hours" | "days") =>
                          handleUpdateStep(selectedStep.id, { delayUnit: val })
                        }
                      >
                        <SelectTrigger className="h-11 text-sm px-3 text-foreground">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="minutes">Minutes</SelectItem>
                          <SelectItem value="hours">Hours</SelectItem>
                          <SelectItem value="days">Days</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Dynamic Configuration Fields */}
                {renderDynamicFields(selectedStep)}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Step Selector Modal — layout mirrors Skoop StepSelector.js */}
      <Dialog open={isAddStepOpen} onOpenChange={setIsAddStepOpen}>
        <DialogContent className="max-w-[960px] max-h-[90vh] overflow-y-auto p-0" hideCloseButton>
          {/* Top banner — green border, like Skoop */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-5 border border-emerald-500/40 bg-emerald-500/5 rounded-t-lg mx-4 mt-4">
            <div>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                Build my campaign manually
                <Sparkles className="h-4 w-4 text-emerald-500" />
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeSelectorTab === "steps"
                  ? "Start by choosing your sequence's first step"
                  : "Add conditions to your sequence and create decision branches"}
              </p>
            </div>

            {/* Steps / Conditions tab switcher */}
            <div className="flex items-center bg-muted/60 border border-border rounded-xl p-1 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSelectorTab("steps")}
                className={cn(
                  "px-5 py-1.5 rounded-lg text-xs font-semibold transition-all",
                  activeSelectorTab === "steps"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Steps
              </button>
              <button
                type="button"
                onClick={() => setActiveSelectorTab("conditions")}
                className={cn(
                  "px-5 py-1.5 rounded-lg text-xs font-semibold transition-all",
                  activeSelectorTab === "conditions"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Conditions
              </button>
            </div>
          </div>

          {/* Loading state */}
          {stepTypesLoading && (
            <div className="flex items-center justify-center p-12 text-sm text-muted-foreground">
              Loading steps…
            </div>
          )}

          {!stepTypesLoading && activeSelectorTab === "steps" && (
            <div className="flex gap-4 p-4">
              {/* Left: Automatic Steps (Email & LinkedIn) — mirrors Skoop Grid item xs=12 md=7 */}
              <div className="flex-1 min-w-0 rounded-xl border border-border/60 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60">
                  <span className="text-sm font-semibold text-foreground">Automatic Steps</span>
                </div>
                <div className="p-4 space-y-5">

                  {/* Email & Messaging — sm:grid-cols-2 */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Email &amp; Messaging
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {emailMsgSteps.map((st) => {
                        const meta = getVisualDetails(st.typeName as any);
                        const isComingSoon = st.typeName === "whatsapp" || st.typeName === "sms";
                        return (
                          <button
                            key={st.id}
                            type="button"
                            disabled={isComingSoon}
                            onClick={isComingSoon ? undefined : () => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all group w-full",
                              isComingSoon ? "opacity-50 cursor-not-allowed" : "hover:border-primary/40 hover:bg-accent/30 cursor-pointer"
                            )}
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                              <meta.icon className={cn("h-4 w-4", meta.tone)} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                  {st.displayName}
                                </span>
                                {isComingSoon && (
                                  <span className="rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wide bg-muted text-muted-foreground whitespace-nowrap">
                                    Soon
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                                {st.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <hr className="border-border/60" />

                  {/* LinkedIn — sm:grid-cols-2 */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      LinkedIn
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {linkedInSteps.map((st) => {
                        const meta = getVisualDetails(st.typeName as any);
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                            className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                          >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                              <meta.icon className={cn("h-4 w-4", meta.tone)} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                                {st.displayName.replace(/^LinkedIn\s+/i, "")}
                              </span>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                                {st.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Manual Execution — mirrors Skoop Grid item xs=12 md=5 */}
              <div className="w-56 shrink-0 rounded-xl border border-border/60 overflow-hidden">
                <div className="px-4 py-3 border-b border-border/60">
                  <span className="text-sm font-semibold text-foreground">Manual execution</span>
                </div>
                <div className="p-3 flex flex-col gap-2">
                  {manualSteps.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {!stepTypesLoading && activeSelectorTab === "conditions" && (
            <div className="p-4 space-y-5">
              {/* Recipient Information — md:grid-cols-3 */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Recipient information
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {recipientInfoConditions.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-border/60" />

              {/* Recipient Actions — md:grid-cols-3 */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Recipient actions
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {recipientActionConditions.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-border/60" />

              {/* Communication — md:grid-cols-3 */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Communication (Call, WhatsApp &amp; SMS)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {callSmsConditions.map((st) => {
                    const meta = getVisualDetails(st.typeName as any);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectNewStepKind(st.typeName as any, st.id, st.displayName, st.category)}
                        className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30 cursor-pointer group w-full"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background shadow-sm">
                          <meta.icon className={cn("h-4 w-4", meta.tone)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors block">
                            {st.displayName}
                          </span>
                          <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                            {st.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="h-2" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating Media Recording HUD */}
      <MediaRecordingHUD
        isRecording={isRecording}
        isPaused={isPaused}
        recordingType={recordingType}
        recordingTime={recordingTime}
        onStop={handleStopRecording}
        onCancel={handleCancelRecording}
        onPause={handlePauseRecording}
        onResume={handleResumeRecording}
      />
    </div>
  );
}
