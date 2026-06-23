"use client";

import { CampaignList } from "@/components/app/campaign-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/app/stat-card";
import { Mail, Send, Reply, AlertTriangle } from "lucide-react";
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

export default function EmailCampaignsPage() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCampaigns() {
      try {
        const res = await fetch("/api/campaigns");
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            const mapped = json.data
              .filter((c: any) => c.channelType === "email")
              .map((c: any) => ({
                id: c.id,
                name: c.name,
                channel: "Email",
                status: c.status.charAt(0).toUpperCase() + c.status.slice(1),
                sent: c.recipients_completed || 0,
                replied: 0,
                replyRate: 0,
                prospects: c.recipients_total || 0,
              }));
            setItems(mapped);
          }
        }
      } catch (err) {
        console.error("Failed to fetch campaigns:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCampaigns();
  }, []);

  const totalSent = items.reduce((acc, c) => acc + c.sent, 0);
  const totalProspects = items.reduce((acc, c) => acc + c.prospects, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Sent (7d)" value={totalSent.toString()} delta={12} icon={Send} />
        <StatCard label="Opens" value="58%" delta={3.2} icon={Mail} />
        <StatCard label="Replies" value="412" delta={8.4} icon={Reply} />
        <StatCard label="Bounce rate" value="1.2%" delta={-0.4} icon={AlertTriangle} />
      </div>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Email campaigns</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-6 text-center text-sm text-muted-foreground animate-pulse">Loading campaigns...</div>
          ) : items.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">No email campaigns found.</div>
          ) : (
            <CampaignList campaigns={items} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
