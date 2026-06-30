"use client";

import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/app/stat-card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "@/i18n/navigation";
import { Mail, Send, Reply, AlertTriangle, ChevronRight, Search, Plus, FolderOpen, Inbox, Users } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";

type Campaign = {
  id: string;
  name: string;
  channel: string;
  status: string;
  sent: number;
  replied: number;
  replyRate: number;
  prospects: number;
  folderName: string | null;
  tags: string[];
};

type Prospect = {
  id: string;
  firstName: string;
  lastName?: string | null;
  title?: string | null;
  company?: string | null;
  linkedinConnectionStatus?: string | null;
};

export default function OutreachPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [stats, setStats] = useState({ sent: 0, openRate: 0, replied: 0, bounceRate: 0 });
  const [loading, setLoading] = useState(true);

  // Filters State
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");

  useEffect(() => {
    async function fetchData() {
      try {
        const [resCampaigns, resProspects, resStats] = await Promise.all([
          fetch("/api/campaigns"),
          fetch("/api/campaigns/recent-contacts"),
          fetch("/api/campaigns/stats/all?range=7d"),
        ]);

        if (resCampaigns.ok) {
          const json = await resCampaigns.json();
          if (json.success && Array.isArray(json.data)) {
            // For detail mapping, fetch details/stats per campaign to get replies,
            // or compute them from the endpoints if bulk stats API returns them.
            // For MVP, we will compute the reply stats directly from the stats mapping or mock if needed.
            const mapped = json.data.map((c: any) => {
              const tagsArray = c.tag_names ? c.tag_names.split(",").map((t: string) => t.trim()).filter(Boolean) : [];
              return {
                id: c.id,
                name: c.name,
                channel: c.channelType === "linkedin" ? "LinkedIn" : "Email",
                status: c.status.charAt(0).toUpperCase() + c.status.slice(1),
                sent: c.recipients_completed || 0,
                replied: c.replied_count || 0,
                replyRate: c.recipients_completed > 0 ? Math.round(((c.replied_count || 0) / c.recipients_completed) * 100) : 0,
                prospects: c.recipients_total || 0,
                folderName: c.folder_name || null,
                tags: tagsArray,
              };
            });
            setCampaigns(mapped);
          }
        }

        if (resProspects.ok) {
          const json = await resProspects.json();
          if (json.success && Array.isArray(json.data)) {
            setProspects(json.data);
          }
        }

        if (resStats.ok) {
          const json = await resStats.json();
          if (json.success && json.data) {
            setStats({
              sent: json.data.sent || 0,
              openRate: Math.round(json.data.openRate || 0),
              replied: json.data.replied || 0,
              bounceRate: Math.round((json.data.bounceRate || 0) * 10) / 10,
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch campaigns data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Compute Unique Folders & Tags for Select Dropdowns
  const folders = useMemo(() => {
    const set = new Set<string>();
    campaigns.forEach((c) => {
      if (c.folderName) set.add(c.folderName);
    });
    return Array.from(set);
  }, [campaigns]);

  const tags = useMemo(() => {
    const set = new Set<string>();
    campaigns.forEach((c) => {
      c.tags.forEach((t) => set.add(t));
    });
    return Array.from(set);
  }, [campaigns]);

  // Apply filters
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
      const matchesFolder = selectedFolder === "all" || c.folderName === selectedFolder;
      const matchesTag = selectedTag === "all" || c.tags.includes(selectedTag);
      return matchesSearch && matchesFolder && matchesTag;
    });
  }, [campaigns, search, selectedFolder, selectedTag]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outreach"
        description="Multichannel campaigns with personalization, follow-ups & reply tracking."
        actions={
          <Button asChild className="bg-gradient-primary text-primary-foreground">
            <Link href="/outreach/campaigns/new">
              <Plus className="mr-1 h-4 w-4" /> New campaign
            </Link>
          </Button>
        }
      />

      {/* Metrics Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Sent (7d)" value={stats.sent.toString()} delta={12} icon={Send} />
        <StatCard label="Opens" value={`${stats.openRate}%`} delta={3.2} icon={Mail} />
        <StatCard label="Replies" value={stats.replied.toString()} delta={8.4} icon={Reply} />
        <StatCard label="Bounce rate" value={`${stats.bounceRate}%`} delta={-0.4} icon={AlertTriangle} />
      </div>

      {/* Two Columns Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Campaigns List */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border-border/60">
            <CardHeader className="border-b border-border/60 pb-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Campaigns</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Manage and monitor all multichannel outreach sequences.
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                {/* Search Input occupies full width */}
                <div className="relative w-full">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name..."
                    className="h-9 pl-8 text-xs w-full"
                  />
                </div>

                {/* Filters row below search input */}
                <div className="flex gap-2 w-full">
                  {/* Folder Filter */}
                  <Select value={selectedFolder} onValueChange={setSelectedFolder}>
                    <SelectTrigger className="h-9 w-full sm:w-1/2 text-xs">
                      <SelectValue placeholder="Folder" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All Folders</SelectItem>
                      {folders.map((f) => (
                        <SelectItem key={f} value={f} className="text-xs">{f}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Tag Filter */}
                  <Select value={selectedTag} onValueChange={setSelectedTag}>
                    <SelectTrigger className="h-9 w-full sm:w-1/2 text-xs">
                      <SelectValue placeholder="Tag" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">All Tags</SelectItem>
                      {tags.map((t) => (
                        <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="py-12 text-center text-sm text-muted-foreground animate-pulse">Loading campaigns...</div>
              ) : filteredCampaigns.length === 0 ? (
                <div className="py-16 px-4 text-center space-y-3 flex flex-col items-center">
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                    <Inbox className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">No campaigns found</h3>
                    <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                      No outreach campaigns match your search query or selected filter criteria.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {filteredCampaigns.map((c) => (
                    <li key={c.id}>
                      <Link href={c.status === "Draft" ? `/outreach/campaigns/new?edit=${c.id}` : `/outreach/campaigns/${c.id}`} className="flex items-center justify-between p-4 hover:bg-muted/30 w-full text-left">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[10px] font-semibold uppercase">{c.channel}</Badge>
                            <Badge className={
                              c.status === "Active" ? "bg-success/15 text-success text-[10px]" :
                              c.status === "Paused" ? "bg-warning/15 text-warning text-[10px]" :
                              "bg-muted text-muted-foreground text-[10px]"
                            }>{c.status}</Badge>
                            {c.folderName && (
                              <Badge variant="secondary" className="text-[10px] text-muted-foreground bg-muted/40">
                                Folder: {c.folderName}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-1.5 truncate text-sm font-semibold text-foreground">{c.name}</div>
                          <div className="mt-0.5 text-xs text-muted-foreground flex flex-wrap items-center gap-x-2">
                            <span>{c.prospects.toLocaleString()} prospects</span>
                            <span>•</span>
                            <span>{c.sent.toLocaleString()} sent</span>
                            <span>•</span>
                            <span>{c.replied} replied</span>
                            {c.tags.length > 0 && (
                              <>
                                <span>•</span>
                                <span className="flex gap-1">
                                  {c.tags.map((t) => (
                                    <span key={t} className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border/40">
                                      #{t}
                                    </span>
                                  ))}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="text-sm font-semibold">{c.replyRate}%</div>
                            <div className="text-[10px] uppercase text-muted-foreground">reply rate</div>
                          </div>
                          <Button variant="ghost" size="icon" aria-label="Open campaign" asChild>
                            <span>
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            </span>
                          </Button>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Recent Prospects */}
        <div className="lg:col-span-1">
          <Card className="border-border/60 h-fit">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Recent prospects</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <div className="py-6 text-center text-sm text-muted-foreground animate-pulse">Loading prospects...</div>
              ) : prospects.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-3 flex flex-col items-center">
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">No prospects found</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Start your campaign outreach to see connections and leads.
                    </p>
                  </div>
                </div>
              ) : (
                prospects.slice(0, 5).map((p) => {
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
                        className={p.linkedinConnectionStatus === "connected" ? "border-success/40 text-success bg-success/5 text-[10px]" : "text-[10px]"}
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
      </div>
    </div>
  );
}
