"use client";

import { CampaignList } from "@/components/app/campaign-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";

type Campaign = {
  id: string;
  name: string;
  channel: string;
  status: string;
  sent: number;
  replied: number;
  replyRate: number;
  prospects: number;
};

type Prospect = {
  id: string;
  firstName: string;
  lastName?: string | null;
  title?: string | null;
  company?: string | null;
  linkedinConnectionStatus?: string | null;
};

export default function LinkedInCampaignsPage() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [prospectsList, setProspectsList] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [resCampaigns, resProspects] = await Promise.all([
          fetch("/api/campaigns"),
          fetch("/api/campaigns/recent-contacts"),
        ]);

        if (resCampaigns.ok) {
          const json = await resCampaigns.json();
          if (json.success && Array.isArray(json.data)) {
            const mapped = json.data
              .filter((c: any) => c.channelType === "linkedin")
              .map((c: any) => ({
                id: c.id,
                name: c.name,
                channel: "LinkedIn",
                status: c.status.charAt(0).toUpperCase() + c.status.slice(1),
                sent: c.recipients_completed || 0,
                replied: 0,
                replyRate: 0,
                prospects: c.recipients_total || 0,
              }));
            setItems(mapped);
          }
        }

        if (resProspects.ok) {
          const json = await resProspects.json();
          if (json.success && Array.isArray(json.data)) {
            setProspectsList(json.data);
          }
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        {loading ? (
          <div className="py-6 text-center text-sm text-muted-foreground animate-pulse">Loading campaigns...</div>
        ) : items.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">No LinkedIn campaigns found.</div>
        ) : (
          <CampaignList campaigns={items} />
        )}
      </div>
      <Card className="border-border/60 h-fit">
        <CardHeader>
          <CardTitle>Recent prospects</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="py-4 text-center text-sm text-muted-foreground animate-pulse">Loading prospects...</div>
          ) : prospectsList.length === 0 ? (
            <div className="py-4 text-center text-sm text-muted-foreground">No recent prospects.</div>
          ) : (
            prospectsList.slice(0, 5).map((p) => {
              const fullName = `${p.firstName} ${p.lastName || ""}`.trim();
              const initials = (p.firstName[0] || "") + (p.lastName?.[0] || "");
              return (
                <div key={p.id} className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-muted text-xs">
                      {initials.toUpperCase() || "P"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{fullName}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {p.title || "Prospect"} · {p.company || "Unknown"}
                    </div>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={p.linkedinConnectionStatus === "connected" ? "border-success/40 text-success bg-success/5" : ""}
                  >
                    {p.linkedinConnectionStatus === "connected" ? "Connected" : "Pending"}
                  </Badge>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
