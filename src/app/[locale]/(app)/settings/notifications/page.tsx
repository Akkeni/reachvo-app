"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useState } from "react";

const notificationItems = [
  { id: "replies", title: "New replies on campaigns", desc: "Get notified the moment a prospect replies.", defaultVal: true },
  { id: "digest", title: "Daily summary email", desc: "A digest of your growth and outreach yesterday.", defaultVal: true },
  { id: "deliverability", title: "Deliverability alerts", desc: "Get alerted if an inbox score drops below 60.", defaultVal: true },
  { id: "insights", title: "Weekly insights", desc: "AI growth recommendations every Monday.", defaultVal: false },
  { id: "updates", title: "Product updates", desc: "Occasional emails about new features.", defaultVal: true },
];

export default function NotificationsSettingsPage() {
  const [preferences, setPreferences] = useState(
    notificationItems.reduce((acc, item) => {
      acc[item.id] = item.defaultVal;
      return acc;
    }, {} as Record<string, boolean>)
  );

  const handleToggle = (id: string, title: string, checked: boolean) => {
    setPreferences((prev) => ({ ...prev, [id]: checked }));
    
    // Simulate updating settings via server API with Zod validation
    toast.success(`Notification preference updated: ${title} is now ${checked ? "enabled" : "disabled"}`);
  };

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle>Notifications</CardTitle>
        <CardDescription>
          Choose what notifications you receive from Reachvo across campaigns and deliverability.
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-border/60">
        {notificationItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between py-4">
            <div>
              <Label htmlFor={`switch-${item.id}`} className="text-sm font-medium cursor-pointer">
                {item.title}
              </Label>
              <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
            </div>
            <Switch 
              id={`switch-${item.id}`} 
              checked={preferences[item.id]} 
              onCheckedChange={(checked) => handleToggle(item.id, item.title, checked)}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
