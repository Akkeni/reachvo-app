"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CalendarDays, Loader2 } from "lucide-react";
import { integrations } from "@/lib/mock";

export default function AccountsPage() {
  const [calendars, setCalendars] = useState<{ id: string; name: string; status: "Connected" | "Available" }[]>([
    { id: "google", name: "Google Calendar", status: "Available" },
    { id: "outlook", name: "Microsoft Outlook Calendar", status: "Available" },
  ]);
  const [connecting, setConnecting] = useState<string | null>(null);

  const connect = (id: string) => {
    setConnecting(id);
    setTimeout(() => {
      setCalendars((prev) => prev.map((c) => (c.id === id ? { ...c, status: "Connected" } : c)));
      setConnecting(null);
    }, 1500);
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Calendar Connections</h2>
          <p className="text-xs text-muted-foreground">Sync external calendars to see meetings alongside your content schedule.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {calendars.map((c) => (
            <Card key={c.id} className="border-border/60">
              <CardContent className="flex items-center justify-between p-5">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-md bg-muted text-primary">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{c.name}</div>
                    <div className="text-xs text-muted-foreground">Two-way sync · OAuth</div>
                  </div>
                </div>
                {c.status === "Connected" ? (
                  <Badge className="bg-success/15 text-success">Connected</Badge>
                ) : (
                  <Button size="sm" className="bg-gradient-primary text-primary-foreground" onClick={() => connect(c.id)}>
                    Connect
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Integrations</h2>
          <p className="text-xs text-muted-foreground">Connect your tools and inboxes.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {integrations.map((i) => (
            <Card key={i.id} className="border-border/60">
              <CardContent className="flex items-center justify-between p-5">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-md bg-muted font-semibold uppercase">{i.name.slice(0, 2)}</div>
                  <div>
                    <div className="text-sm font-semibold">{i.name}</div>
                    <div className="text-xs text-muted-foreground">{i.desc}</div>
                  </div>
                </div>
                {i.status === "Connected" ? (
                  <Badge className="bg-success/15 text-success">Connected</Badge>
                ) : i.status === "Available" ? (
                  <Button size="sm" className="bg-gradient-primary text-primary-foreground">Connect</Button>
                ) : (
                  <Badge variant="outline">Soon</Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <Dialog open={!!connecting} onOpenChange={(o) => !o && setConnecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connecting to {calendars.find((c) => c.id === connecting)?.name}…</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center gap-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Completing OAuth handshake…
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
