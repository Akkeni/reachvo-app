"use client";

import { Sparkles, Calendar, Globe } from "lucide-react";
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
import { cn } from "@/lib/utils";

const TIMEZONES = [
  "UTC", "Europe/London", "Europe/Berlin", "Europe/Paris", "America/New_York",
  "America/Chicago", "America/Los_Angeles", "Asia/Kolkata", "Asia/Singapore",
  "Asia/Tokyo", "Australia/Sydney",
];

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
