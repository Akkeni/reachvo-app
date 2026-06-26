"use client";

import { useState } from "react";
import { Mic, Video, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


export function PersonalizationDropdown({ 
  onSelect,
  direction = "down"
}: { 
  onSelect: (tag: string) => void;
  direction?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);
  const tags = [
    { label: "First Name", value: "{{firstName}}" },
    { label: "Last Name", value: "{{lastName}}" },
    { label: "Company", value: "{{company}}" },
    { label: "Job Title", value: "{{title}}" },
    { label: "Location", value: "{{location}}" },
  ];

  return (
    <div className="relative inline-block text-left">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 rounded-xl text-xs gap-1 border-dashed text-foreground cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <span className="text-primary font-bold">{`{ }`}</span>
        Personalize
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className={cn(
            "absolute w-44 rounded-xl border border-border bg-popover text-popover-foreground shadow-lg focus:outline-none z-40 p-1",
            direction === "up" ? "bottom-full mb-1 left-0" : "left-0 mt-1"
          )}>
            {tags.map((tag) => (
              <button
                key={tag.value}
                type="button"
                onClick={() => {
                  onSelect(tag.value);
                  setOpen(false);
                }}
                className="flex w-full items-center rounded-lg px-3 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground transition-colors font-medium text-foreground cursor-pointer"
              >
                {tag.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function RecordingTriggerMenu({ 
  onStartRecording,
  direction = "down"
}: { 
  onStartRecording: (type: "audio" | "video" | "screen") => void;
  direction?: "up" | "down";
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 rounded-xl text-xs gap-1 text-foreground cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <Mic className="h-3.5 w-3.5 text-rose-500" />
        Record
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className={cn(
            "absolute w-48 rounded-xl border border-border bg-popover text-popover-foreground shadow-lg focus:outline-none z-40 p-1",
            direction === "up" ? "bottom-full mb-1 left-0" : "left-0 mt-1"
          )}>
            <button
              type="button"
              onClick={() => {
                onStartRecording("audio");
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground transition-colors font-medium text-foreground cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5 text-rose-500" />
              Record Audio
            </button>
            <button
              type="button"
              onClick={() => {
                onStartRecording("video");
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground transition-colors font-medium text-foreground cursor-pointer"
            >
              <Video className="h-3.5 w-3.5 text-blue-500" />
              Record Video (Cam)
            </button>
            <button
              type="button"
              onClick={() => {
                onStartRecording("screen");
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground transition-colors font-medium text-foreground cursor-pointer"
            >
              <Monitor className="h-3.5 w-3.5 text-emerald-500" />
              Record Screen
            </button>
          </div>
        </>
      )}
    </div>
  );
}
