"use client";

import { Button } from "@/components/ui/button";
import { Mic, Square, Pause, Play, Trash2 } from "lucide-react";

export const MAX_RECORDING_SECONDS = 15;

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

interface MediaRecordingHUDProps {
  isRecording: boolean;
  isPaused: boolean;
  recordingType: "audio" | "video" | "screen" | null;
  /** Time elapsed in seconds */
  recordingTime: number;
  onStop: () => void;
  onCancel: () => void;
  onPause: () => void;
  onResume: () => void;
}

export function MediaRecordingHUD({
  isRecording,
  isPaused,
  recordingType,
  recordingTime,
  onStop,
  onCancel,
  onPause,
  onResume,
}: MediaRecordingHUDProps) {
  if (!isRecording) return null;

  const timeLeft = Math.max(0, MAX_RECORDING_SECONDS - recordingTime);
  const isNearEnd = timeLeft <= 5;

  return (
    <div className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-background border border-border rounded-2xl w-[450px] p-5 shadow-2xl flex flex-col gap-4 animate-in zoom-in-95 duration-200 text-foreground">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border/80">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              {!isPaused ? (
                <>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </>
              ) : (
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-zinc-400 dark:bg-zinc-500" />
              )}
            </span>
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest leading-none">
              {isPaused ? "Recording Paused" : "Recording"}
            </span>
          </div>
          <span className="text-[10px] font-semibold bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 capitalize tracking-wide">
            {recordingType === "audio" ? "Audio" : recordingType === "video" ? "Video" : "Screen"}
          </span>
        </div>

        {/* Content Section */}
        <div className="flex items-center gap-5 my-1">
          {/* Mic Box Icon */}
          <div className="relative flex-shrink-0">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-blue-500/5 dark:from-indigo-600/20 dark:via-purple-600/20 dark:to-blue-500/10 border border-indigo-500/20 dark:border-indigo-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.08)] dark:shadow-[0_0_15px_rgba(99,102,241,0.15)]">
              <Mic className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
          </div>

          {/* Time & Waveform */}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            {/* Timer */}
            <div className={`text-4xl font-bold font-mono tracking-tight leading-none ${isNearEnd ? "text-red-500" : "text-foreground"}`}>
              {formatTime(timeLeft)}
            </div>

            {/* Waveform */}
            <div className="flex items-end gap-1.5 mt-3 h-6">
              {Array.from({ length: 24 }).map((_, i) => {
                const duration = (0.6 + (i % 4) * 0.12).toFixed(2);
                const delay = (i * 0.04).toFixed(2);
                return (
                  <div
                    key={i}
                    className="w-1 rounded-full bg-gradient-to-t from-blue-500 via-indigo-500 to-purple-500 dark:from-blue-450 dark:via-indigo-450 dark:to-purple-450"
                    style={{
                      height: isPaused ? "4px" : "10px",
                      animation: isPaused
                        ? "none"
                        : `waveBar ${duration}s ${delay}s ease-in-out infinite alternate`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-3 border-t border-border/80 mt-1">
          {/* Pause / Resume */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={isPaused ? onResume : onPause}
            className="h-9 rounded-xl px-3.5 text-xs font-semibold gap-2 cursor-pointer transition-colors"
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isPaused ? "Resume" : "Pause"}
          </Button>

          {/* Stop & Save */}
          <Button
            type="button"
            size="sm"
            onClick={onStop}
            className="h-9 rounded-xl px-4 text-xs font-bold gap-2 cursor-pointer bg-red-600 hover:bg-red-700 text-white border-0 shadow-[0_2px_10px_rgba(220,38,38,0.15)] transition-colors"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Save Recording
          </Button>

          {/* Discard */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="h-9 text-muted-foreground hover:text-destructive px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Discard
          </Button>
        </div>
      </div>

      <style>{`
        @keyframes waveBar {
          from { height: 4px; }
          to { height: 24px; }
        }
      `}</style>
    </div>
  );
}
