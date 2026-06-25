"use client";

import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Send, Copy, Trash2 } from "lucide-react";
import { webhooks, supportedEvents } from "@/lib/crm-mock";

export default function WebhooksPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Webhooks"
        description="Send real-time events to external apps (Zapier, n8n, Make.com)"
        actions={<Button className="bg-gradient-primary text-primary-foreground"><Plus className="mr-1 h-4 w-4" /> Add Webhook</Button>}
      />

      <div className="space-y-3">
        {webhooks.map((w) => (
          <Card key={w.id} className="border-border/60">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <code className="block truncate rounded bg-muted px-2 py-1 font-mono text-xs">{w.url}</code>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {w.events.map((e) => <Badge key={e} variant="outline">{e}</Badge>)}
                  </div>
                </div>
                <Switch checked={w.active} />
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
                <span>Last fired: {w.lastFired}</span>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline"><Send className="mr-1 h-3.5 w-3.5" /> Test Ping</Button>
                  <Button size="sm" variant="outline"><Copy className="mr-1 h-3.5 w-3.5" /> Copy Secret</Button>
                  <Button size="sm" variant="ghost" className="text-red-500"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Supported Events</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {supportedEvents.map((e) => (
              <code key={e} className="rounded-md bg-muted px-2 py-1.5 font-mono text-xs">{e}</code>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
