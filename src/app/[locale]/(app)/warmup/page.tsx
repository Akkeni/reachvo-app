"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { warmupInboxes } from "@/lib/mock";
import { Mail } from "lucide-react";
import { toast } from "sonner";

function scoreColor(s: number) {
  if (s >= 85) return "border-success/40 text-success";
  if (s >= 65) return "border-primary/40 text-primary";
  if (s >= 45) return "border-warning/40 text-warning";
  return "border-destructive/40 text-destructive";
}

export default function WarmupHome() {
  // Use state to track switch states locally for optimistic updates and debouncing
  const [inboxStates, setInboxStates] = useState<Record<string, { active: boolean; pending: boolean }>>(() => {
    const initial: Record<string, { active: boolean; pending: boolean }> = {};
    warmupInboxes.forEach((w) => {
      initial[w.id] = { active: true, pending: false };
    });
    return initial;
  });

  // Track active debounces by inbox ID
  const debounceTimers = useRef<Record<string, NodeJS.Timeout>>({});

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      Object.values(debounceTimers.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  const handleToggle = (id: string, email: string, currentVal: boolean) => {
    const newVal = !currentVal;

    // 1. Optimistic Update: Change status immediately in the UI and set pending state
    setInboxStates((prev) => ({
      ...prev,
      [id]: { active: newVal, pending: true },
    }));

    // 2. Debouncing: Clear existing pending timer for this inbox
    if (debounceTimers.current[id]) {
      clearTimeout(debounceTimers.current[id]);
    }

    // 3. Set a new timer to simulate the API call after 500ms
    debounceTimers.current[id] = setTimeout(async () => {
      try {
        // Mock API Mutation Request (Tenant-scoped context assumed in backend API)
        console.log(`[API Mutation] Workspace/Inbox Warmup Toggled: ${email} -> ${newVal ? "ON" : "OFF"}`);
        
        // Show completion toast
        toast.success(`Warmup ${newVal ? "enabled" : "disabled"} for ${email}`, {
          description: `Deliverability warming settings updated successfully.`,
        });

        // Set pending to false once mutation finishes
        setInboxStates((prev) => ({
          ...prev,
          [id]: { ...prev[id], pending: false },
        }));
      } catch (err) {
        // Rollback on error
        setInboxStates((prev) => ({
          ...prev,
          [id]: { active: currentVal, pending: false },
        }));
        toast.error(`Failed to update warmup settings for ${email}`);
      }
    }, 500);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {warmupInboxes.map((w) => {
        const state = inboxStates[w.id] || { active: true, pending: false };
        return (
          <Card key={w.id} className="border-border/60">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-md bg-muted text-muted-foreground">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{w.email}</div>
                    <div className="text-xs text-muted-foreground">
                      {state.active ? w.status : "Inactive"}
                      {state.pending && " (updating...)"}
                    </div>
                  </div>
                </div>
                <Switch
                  checked={state.active}
                  onCheckedChange={() => handleToggle(w.id, w.email, state.active)}
                  disabled={state.pending}
                />
              </div>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold">
                    {w.score}
                    <span className="text-base text-muted-foreground">/100</span>
                  </div>
                  <Badge variant="outline" className={`${scoreColor(w.score)} mt-2`}>
                    Deliverability score
                  </Badge>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <div>{w.sent} sent today</div>
                  <div>{w.received} received</div>
                  <div className={w.spam > 2 ? "text-destructive" : ""}>
                    {w.spam} in spam
                  </div>
                </div>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-gradient-primary transition-all duration-350"
                  style={{ width: state.active ? `${w.score}%` : "0%" }}
                />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
