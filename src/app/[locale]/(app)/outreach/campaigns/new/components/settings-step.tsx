"use client";

import { useState, useEffect } from "react";
import { Sparkles, Calendar, Globe, Clock, CalendarDays, ExternalLink, Clock4 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, getTimezones } from "@/lib/utils";
import Link from "next/link";

const TIMEZONES = getTimezones();

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface WorkingSchedule {
  id: string;
  name: string;
  timezone: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  sendInterval: number;
  isDefault: boolean;
}

function formatTime12h(timeStr: string): string {
  if (!timeStr) return "";
  const [hStr, mStr] = timeStr.split(":");
  const h = parseInt(hStr, 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const formattedHour = h % 12 === 0 ? 12 : h % 12;
  return `${formattedHour}:${mStr} ${ampm}`;
}

export function SettingsStep(props: {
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
  scheduleId: string | null;
  setScheduleId: (v: string | null) => void;
}) {
  const [workingSchedules, setWorkingSchedules] = useState<WorkingSchedule[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);

  // Fetch working schedules on mount
  useEffect(() => {
    async function loadSchedules() {
      setSchedulesLoading(true);
      try {
        const res = await fetch("/api/campaigns/schedules/all");
        const json = await res.json();
        if (res.ok && json.success) {
          setWorkingSchedules(json.data || []);
        }
      } catch (err) {
        console.error("Failed to load working schedules", err);
      } finally {
        setSchedulesLoading(false);
      }
    }
    loadSchedules();
  }, []);

  const selectedSchedule = workingSchedules.find((s) => s.id === props.scheduleId) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Schedule &amp; launch</h2>
        <p className="text-sm text-muted-foreground">Choose when the campaign should start and how it tracks engagement.</p>
      </div>

      {/* Start timing */}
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

      {/* Working Schedule selector */}
      <div className="space-y-3 rounded-xl border border-border/60 p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold flex items-center gap-1.5">
              <Clock4 className="h-4 w-4 text-primary" />
              Working Schedule
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Restrict sending to specific hours and days only.
            </div>
          </div>
          <Link
            href="/settings/schedules"
            target="_blank"
            className="text-xs text-primary hover:underline flex items-center gap-1"
          >
            Manage <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {schedulesLoading ? (
          <div className="h-10 rounded-xl bg-muted/40 animate-pulse" />
        ) : workingSchedules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 bg-muted/10 p-4 text-center space-y-2">
            <p className="text-xs text-muted-foreground">
              No working schedules configured yet. Create one to control when your campaign runs.
            </p>
            <Link
              href="/settings/schedules"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold hover:underline"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Create a working schedule
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <Select
              value={props.scheduleId ?? "none"}
              onValueChange={(v) => props.setScheduleId(v === "none" ? null : v)}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Select a working schedule" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  <span className="text-muted-foreground">No schedule — send anytime</span>
                </SelectItem>
                {workingSchedules.map((ws) => (
                  <SelectItem key={ws.id} value={ws.id}>
                    <span className="flex items-center gap-2">
                      {ws.name}
                      {ws.isDefault && (
                        <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1.5 rounded-full">
                          Default
                        </span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Inline summary for selected schedule */}
            {selectedSchedule && (
              <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3 grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Hours</span>
                  <p className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                    {formatTime12h(selectedSchedule.startTime)} – {formatTime12h(selectedSchedule.endTime)}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Timezone</span>
                  <p className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Globe className="h-3 w-3 text-muted-foreground shrink-0" />
                    {selectedSchedule.timezone}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Days</span>
                  <div className="flex flex-wrap gap-0.5">
                    {DAYS_SHORT.map((day, idx) => {
                      const isActive = selectedSchedule.workingDays.includes(idx);
                      return (
                        <span
                          key={day}
                          className={cn(
                            "text-[9px] font-bold px-1.5 py-0.5 rounded border",
                            isActive
                              ? "bg-primary/10 text-primary border-primary/20"
                              : "bg-muted/30 text-muted-foreground/40 border-transparent"
                          )}
                        >
                          {day}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tracking */}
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

      {/* Summary */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-primary">Summary</div>
        <div className="mt-2 text-sm">
          <span className="font-semibold">{props.name || "Untitled campaign"}</span> · {props.leadCount} prospects ·{" "}
          {props.schedule === "now" ? "starts immediately" : `starts ${props.date || "—"} ${props.time} (${props.tz})`}
          {selectedSchedule && (
            <span className="text-muted-foreground"> · schedule: <span className="text-foreground font-medium">{selectedSchedule.name}</span></span>
          )}
        </div>
      </div>
    </div>
  );
}
