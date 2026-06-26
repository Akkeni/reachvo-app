"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Calendar, Clock, Globe, Plus, Trash2, Edit, Check, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

interface Schedule {
  id: string;
  name: string;
  timezone: string;
  workingDays: number[];
  startTime: string; // HH:mm:ss
  endTime: string; // HH:mm:ss
  sendInterval: number;
  isDefault: boolean;
}

const COMMON_TIMEZONES = [
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "America/New_York", label: "Eastern Time (ET) - New York" },
  { value: "America/Chicago", label: "Central Time (CT) - Chicago" },
  { value: "America/Denver", label: "Mountain Time (MT) - Denver" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT) - Los Angeles" },
  { value: "Europe/London", label: "Greenwich Mean Time (GMT) - London" },
  { value: "Europe/Paris", label: "Central European Time (CET) - Paris" },
  { value: "Asia/Kolkata", label: "Indian Standard Time (IST) - Kolkata" },
  { value: "Asia/Singapore", label: "Singapore Time (SGT)" },
  { value: "Asia/Tokyo", label: "Japan Standard Time (JST) - Tokyo" },
  { value: "Australia/Sydney", label: "Australian Eastern Time (AET) - Sydney" },
];

const DAYS_OF_WEEK = [
  { label: "Mon", value: 1, fullName: "Monday" },
  { label: "Tue", value: 2, fullName: "Tuesday" },
  { label: "Wed", value: 3, fullName: "Wednesday" },
  { label: "Thu", value: 4, fullName: "Thursday" },
  { label: "Fri", value: 5, fullName: "Friday" },
  { label: "Sat", value: 6, fullName: "Saturday" },
  { label: "Sun", value: 0, fullName: "Sunday" },
];

// Generate 30-minute interval lists for dropdown timing selection
const TIME_OPTIONS = Array.from({ length: 48 }).map((_, i) => {
  const totalMinutes = i * 30;
  const hour24 = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const ampm = hour24 >= 12 ? "PM" : "AM";
  
  const valStr = `${hour24.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`; // "08:30"
  const labelStr = `${hour12.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")} ${ampm}`; // "08:30 AM"
  
  return { value: valStr, label: labelStr, minutes: totalMinutes };
});

// Helper to format HH:mm:ss or HH:mm into 12-hour AM/PM format
function formatTime12h(timeStr: string): string {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  const h = parseInt(hStr, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const formattedHour = h % 12 === 0 ? 12 : h % 12;
  return `${formattedHour}:${mStr} ${ampm}`;
}

// Convert any direct user typing back to 24h (HH:mm) format
function parseTo24h(input: string): string {
  const cleaned = input.trim();
  if (/^\d{2}:\d{2}$/.test(cleaned)) {
    return cleaned;
  }
  // Try matching "09:00 AM", "9:30pm", etc.
  const match = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (match) {
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const ampm = match[3]?.toUpperCase();
    if (ampm === "PM" && h < 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
  }
  return cleaned;
}

// Interactive Time Combobox input component
function TimePickerInput({
  value,
  onChange,
  disabledValuesBefore,
  placeholder,
  id,
}: {
  value: string;
  onChange: (val: string) => void;
  disabledValuesBefore?: string; // HH:mm format
  placeholder: string;
  id: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [typedValue, setTypedValue] = useState("");

  const option = TIME_OPTIONS.find((o) => o.value === value);
  const displayVal = option ? option.label : value;

  useEffect(() => {
    setTypedValue(displayVal);
  }, [value, displayVal]);

  const handleBlur = () => {
    setTimeout(() => {
      setIsOpen(false);
      const parsed = parseTo24h(typedValue);
      onChange(parsed);
    }, 180);
  };

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  const limitMinutes = disabledValuesBefore
    ? (() => {
        const [h, m] = disabledValuesBefore.split(":").map(Number);
        return h * 60 + m;
      })()
    : -1;

  return (
    <div className="relative">
      <div className="relative">
        <Input
          id={id}
          type="text"
          value={typedValue}
          onChange={(e) => setTypedValue(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onBlur={handleBlur}
          className="h-11 px-4 pr-10 rounded-xl text-sm w-full text-foreground bg-background border-border"
          placeholder={placeholder}
          required
        />
        <Clock className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-popover text-popover-foreground border border-border rounded-xl shadow-lg max-h-56 overflow-y-auto p-1 animate-in fade-in duration-100">
          {TIME_OPTIONS.map((opt) => {
            const isDisabled = limitMinutes !== -1 && opt.minutes <= limitMinutes;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={isDisabled}
                onMouseDown={() => handleSelect(opt.value)}
                className={cn(
                  "w-full text-left px-3 py-2 text-xs rounded-lg transition-colors flex items-center justify-between",
                  isDisabled
                    ? "opacity-35 cursor-not-allowed bg-muted/10 text-muted-foreground"
                    : "hover:bg-accent hover:text-accent-foreground cursor-pointer text-foreground",
                  value === opt.value && "bg-primary/10 text-primary font-semibold"
                )}
              >
                <span>{opt.label}</span>
                {value === opt.value && <Check className="h-3.5 w-3.5 text-primary" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function WorkingSchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]); // Default Mon-Fri
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [sendInterval, setSendInterval] = useState(20);
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load schedules
  useEffect(() => {
    fetchSchedules();
  }, []);

  async function fetchSchedules() {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns/schedules/all");
      const json = await res.json();
      if (res.ok && json.success) {
        setSchedules(json.data || []);
      } else {
        toast.error("Failed to load schedules.");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred loading schedules.");
    } finally {
      setLoading(false);
    }
  }

  // Open modal for creating new schedule
  function handleOpenCreate() {
    setEditingSchedule(null);
    setName("");
    setTimezone("UTC");
    setSelectedDays([1, 2, 3, 4, 5]);
    setStartTime("09:00");
    setEndTime("17:00");
    setSendInterval(20);
    setIsDefault(schedules.length === 0); // Default to true if it is the first schedule
    setModalOpen(true);
  }

  // Open modal for editing schedule
  function handleOpenEdit(schedule: Schedule) {
    setEditingSchedule(schedule);
    setName(schedule.name);
    setTimezone(schedule.timezone);
    setSelectedDays(schedule.workingDays);
    setStartTime(schedule.startTime.slice(0, 5)); // "09:00:00" -> "09:00"
    setEndTime(schedule.endTime.slice(0, 5)); // "17:00:00" -> "17:00"
    setSendInterval(schedule.sendInterval);
    setIsDefault(schedule.isDefault);
    setModalOpen(true);
  }

  // Toggle day selection
  function handleToggleDay(dayValue: number) {
    if (selectedDays.includes(dayValue)) {
      setSelectedDays(selectedDays.filter((d) => d !== dayValue));
    } else {
      setSelectedDays([...selectedDays, dayValue].sort((a, b) => a - b));
    }
  }

  // Handle Save
  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Schedule name is required.");
      return;
    }
    if (selectedDays.length === 0) {
      toast.error("Please select at least one working day.");
      return;
    }

    // Verify times are valid HH:mm
    const startRegex = /^\d{2}:\d{2}$/;
    if (!startRegex.test(startTime) || !startRegex.test(endTime)) {
      toast.error("Please enter valid times (e.g., 09:00 AM or 17:00).");
      return;
    }

    // Double-check start <= end
    const [startH, startM] = startTime.split(":").map(Number);
    const [endH, endM] = endTime.split(":").map(Number);
    const startTotal = startH * 60 + startM;
    const endTotal = endH * 60 + endM;

    if (endTotal <= startTotal) {
      toast.error("End Time must be strictly after Start Time.");
      return;
    }

    setSaving(true);
    const payload = {
      name,
      timezone,
      workingDays: selectedDays,
      startTime: `${startTime}:00`, // Format as HH:mm:ss
      endTime: `${endTime}:00`, // Format as HH:mm:ss
      sendInterval: Number(sendInterval),
      isDefault,
    };

    try {
      const url = editingSchedule
        ? `/api/campaigns/schedules/${editingSchedule.id}`
        : "/api/campaigns/schedules";
      const method = editingSchedule ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(
          editingSchedule
            ? "Schedule updated successfully."
            : "Schedule created successfully."
        );
        setModalOpen(false);
        fetchSchedules();
      } else {
        toast.error(json.error || "Failed to save schedule.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error occurred while saving schedule.");
    } finally {
      setSaving(false);
    }
  }

  // Handle Delete
  async function handleDeleteSchedule(id: string, isDefaultSchedule: boolean) {
    if (isDefaultSchedule) {
      toast.error("Cannot delete the default schedule. Make another schedule default first.");
      return;
    }
    if (!confirm("Are you sure you want to delete this schedule?")) {
      return;
    }

    try {
      const res = await fetch(`/api/campaigns/schedules/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Schedule deleted successfully.");
        fetchSchedules();
      } else {
        toast.error(json.error || "Failed to delete schedule.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error occurred while deleting schedule.");
    }
  }

  // Handle Mark Default
  async function handleMarkDefault(schedule: Schedule) {
    if (schedule.isDefault) return;

    try {
      const res = await fetch(`/api/campaigns/schedules/${schedule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`"${schedule.name}" is now the default schedule.`);
        fetchSchedules();
      } else {
        toast.error(json.error || "Failed to set default schedule.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error occurred setting default schedule.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Working Schedules</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Define daily working hour schedules and wait intervals between outgoing actions.
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="bg-gradient-primary text-primary-foreground gap-2">
          <Plus className="h-4 w-4" />
          Add Schedule
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[200px] border border-border/60 bg-card rounded-xl">
          <span className="text-sm text-muted-foreground animate-pulse">Loading schedules...</span>
        </div>
      ) : schedules.length === 0 ? (
        <Card className="border-border/60 bg-muted/10">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="rounded-full bg-primary/10 p-3 text-primary mb-4">
              <Settings className="h-6 w-6" />
            </div>
            <h3 className="font-semibold text-lg">No schedules configured</h3>
            <p className="text-sm text-muted-foreground max-w-[360px] mt-1 mb-6 leading-relaxed">
              Create a custom timing boundary to manage delivery time ranges and throttle campaigns.
            </p>
            <Button onClick={handleOpenCreate} className="bg-gradient-primary text-primary-foreground gap-2">
              <Plus className="h-4 w-4" />
              Create First Schedule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {schedules.map((schedule) => {
            return (
              <Card key={schedule.id} className={cn("border-border/60 transition-all hover:border-primary/30", schedule.isDefault && "border-primary/40 bg-primary/[0.01] shadow-sm")}>
                <CardHeader className="flex flex-row items-start justify-between pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base tracking-tight text-foreground truncate max-w-[200px]">
                        {schedule.name}
                      </h3>
                      {schedule.isDefault && (
                        <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase leading-none">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5 shrink-0" />
                      {schedule.timezone}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-lg"
                      onClick={() => handleOpenEdit(schedule)}
                      title="Edit Schedule"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-lg"
                      onClick={() => handleDeleteSchedule(schedule.id, schedule.isDefault)}
                      disabled={schedule.isDefault}
                      title={schedule.isDefault ? "Cannot delete default schedule" : "Delete Schedule"}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 pt-1 border-t border-border/30">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                        Hours
                      </span>
                      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {formatTime12h(schedule.startTime)} - {formatTime12h(schedule.endTime)}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                        Interval
                      </span>
                      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Settings className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        {schedule.sendInterval} min wait
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                      Working Days
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {DAYS_OF_WEEK.map((day) => {
                        const isActive = schedule.workingDays.includes(day.value);
                        return (
                          <span
                            key={day.value}
                            className={cn(
                              "text-[10px] font-semibold px-2 py-0.5 rounded-md border",
                              isActive
                                ? "bg-primary/10 text-primary border-primary/20"
                                : "bg-muted/40 text-muted-foreground border-transparent"
                            )}
                          >
                            {day.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {!schedule.isDefault && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMarkDefault(schedule)}
                      className="w-full mt-2 rounded-xl text-xs font-semibold hover:bg-muted"
                    >
                      Make default schedule
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-[460px] rounded-2xl p-5 gap-4 bg-background border-border">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground">
              {editingSchedule ? "Edit Schedule" : "Create New Schedule"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveSchedule} className="space-y-4 pt-1.5">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="schedule-name" className="text-sm font-semibold text-foreground">
                Schedule Name
              </Label>
              <Input
                id="schedule-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., US business hours, Weekends"
                className="h-11 px-4 rounded-xl text-sm text-foreground bg-background border-border"
                required
              />
            </div>

            {/* Timezone */}
            <div className="space-y-1.5">
              <Label htmlFor="schedule-timezone" className="text-sm font-semibold text-foreground">
                Timezone
              </Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger id="schedule-timezone" className="h-11 px-4 rounded-xl text-sm w-full text-foreground bg-background border-border">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Working Days */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-foreground">Working Days</Label>
              <div className="flex justify-between gap-1.5">
                {DAYS_OF_WEEK.map((day) => {
                  const isActive = selectedDays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => handleToggleDay(day.value)}
                      className={cn(
                        "w-11 h-11 text-xs font-semibold rounded-xl border flex items-center justify-center cursor-pointer transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-background text-muted-foreground border-border hover:bg-muted/40"
                      )}
                      title={day.fullName}
                    >
                      {day.label.slice(0, 2)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="start-time" className="text-sm font-semibold text-foreground">
                  Start Time
                </Label>
                <TimePickerInput
                  id="start-time"
                  value={startTime}
                  onChange={setStartTime}
                  placeholder="e.g., 09:00 AM"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="end-time" className="text-sm font-semibold text-foreground">
                  End Time
                </Label>
                <TimePickerInput
                  id="end-time"
                  value={endTime}
                  onChange={setEndTime}
                  disabledValuesBefore={startTime}
                  placeholder="e.g., 05:00 PM"
                />
              </div>
            </div>

            {/* Wait interval */}
            <div className="space-y-1.5">
              <Label htmlFor="send-interval" className="text-sm font-semibold flex items-center justify-between text-foreground">
                <span>Wait time between recipients (minutes)</span>
                <span className="text-xs font-normal text-muted-foreground">e.g., 20</span>
              </Label>
              <Input
                id="send-interval"
                type="number"
                min={1}
                max={1440}
                value={sendInterval}
                onChange={(e) => setSendInterval(Math.max(1, Number(e.target.value)))}
                className="h-11 px-4 rounded-xl text-sm text-foreground bg-background border-border"
                required
              />
              <p className="text-[10px] text-muted-foreground leading-normal mt-1">
                Jitter is added automatically to mimic manual behavior and safeguard email accounts.
              </p>
            </div>

            {/* Default toggle */}
            {(!editingSchedule || !editingSchedule.isDefault) && (
              <div className="flex items-center gap-2.5 py-1.5 cursor-pointer">
                <input
                  id="is-default-checkbox"
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer bg-background"
                />
                <Label htmlFor="is-default-checkbox" className="text-xs font-semibold cursor-pointer text-foreground">
                  Set as default schedule for new campaigns
                </Label>
              </div>
            )}

            <DialogFooter className="pt-2 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="rounded-xl h-11 text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-gradient-primary text-primary-foreground rounded-xl h-11 text-xs font-bold shadow-md hover:shadow-lg"
              >
                {saving ? "Saving..." : editingSchedule ? "Save Changes" : "Save Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
