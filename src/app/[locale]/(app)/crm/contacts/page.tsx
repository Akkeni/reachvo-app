"use client";

import { useState, useEffect } from "react";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, UserCheck, Flame, Send, Search, Upload, Plus, MoreHorizontal, ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { contacts } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import { SegmentBuilder } from "@/components/app/segment-builder";
import Link from "next/link";

const statusMap = {
  connected: { label: "Connected", class: "bg-success/15 text-success" },
  pending: { label: "Pending", class: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  not_connected: { label: "Not connected", class: "bg-muted text-muted-foreground" },
} as const;

export default function ContactsPage() {
  const [tab, setTab] = useState<"all" | "hot">("all");
  const [segOpen, setSegOpen] = useState(false);
  const [dbContacts, setDbContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    async function loadContacts() {
      try {
        const res = await fetch("/api/crm/contacts");
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            setDbContacts(json.data);
          }
        }
      } catch (err) {
        console.error("Error loading contacts:", err);
      } finally {
        setLoading(false);
      }
    }
    loadContacts();
  }, []);

  const combinedContacts = [...dbContacts, ...contacts];

  // Dynamically compute stats from combined contact list
  const totalCount = combinedContacts.length;
  const connectedCount = combinedContacts.filter((c) => c.linkedinStatus === "connected").length;
  const hotCount = combinedContacts.filter((c) => c.hot).length;
  const inCampaignCount = combinedContacts.filter((c) => {
    const campaignsCount = parseInt(c.campaigns);
    return isNaN(campaignsCount) ? c.campaigns !== "0 active" : campaignsCount > 0;
  }).length;
  const connectedPct = totalCount > 0 ? Math.round((connectedCount / totalCount) * 100) : 0;

  // Filter list in real-time
  const filtered = combinedContacts.filter((c) => {
    if (tab === "hot" && !c.hot) return false;
    if (status !== "all" && c.linkedinStatus !== status) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = c.name?.toLowerCase().includes(q);
      const matchCompany = c.company?.toLowerCase().includes(q);
      const matchEmail = c.email?.toLowerCase().includes(q);
      const matchTitle = c.title?.toLowerCase().includes(q);
      if (!matchName && !matchCompany && !matchEmail && !matchTitle) return false;
    }
    return true;
  });

  const list = filtered;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contacts"
        description="Your prospect database"
        actions={
          <>
            <Button variant="outline"><Upload className="mr-1 h-4 w-4" /> Import CSV</Button>
            <Button className="bg-gradient-primary text-primary-foreground" asChild>
              <Link href="/crm/contacts/new">
                <Plus className="mr-1 h-4 w-4" /> Add Contact
              </Link>
            </Button>
          </>
        }
      />

      <Card className="border-border/60">
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search by name, company, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="connected">Connected</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="not_connected">Not connected</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setSegOpen(true)}><Layers className="mr-1 h-4 w-4" /> Segments</Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Contacts" value={totalCount.toLocaleString()} icon={Users} />
        <StatCard label="Connected" value={connectedCount.toLocaleString()} hint={`${connectedPct}% of total`} icon={UserCheck} />
        <StatCard label="Hot Leads" value={`🔥 ${hotCount}`} icon={Flame} />
        <StatCard label="In Campaign" value={inCampaignCount.toLocaleString()} icon={Send} />
      </div>

      <div className="flex items-center gap-1 border-b border-border/60">
        {(["all", "hot"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("border-b-2 px-3 py-2 text-sm capitalize", tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {t === "all" ? "All contacts" : "Hot leads"}
          </button>
        ))}
      </div>

      <Card className="border-border/60">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border/60 bg-muted/40 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 w-8"><Checkbox /></th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">LinkedIn</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Campaigns</th>
                <th className="px-4 py-3 font-medium">Last activity</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3"><Checkbox /></td>
                  <td className="px-4 py-3">
                    <Link href={`/crm/contacts/${c.id}`} className="flex items-center gap-3 hover:text-primary">
                      <Avatar className="h-8 w-8"><AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{c.initials}</AvatarFallback></Avatar>
                      <div>
                        <div className="font-medium leading-tight">{c.name}</div>
                        <div className="text-xs text-muted-foreground">{c.title}</div>
                      </div>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.company}</td>
                  <td className="px-4 py-3"><Badge className={(statusMap[c.linkedinStatus as keyof typeof statusMap] || statusMap.not_connected).class}>{(statusMap[c.linkedinStatus as keyof typeof statusMap] || statusMap.not_connected).label}</Badge></td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className={cn("gap-1", c.hot && "border-amber-500/40 text-amber-600 dark:text-amber-400")}>
                      {c.hot && <Flame className="h-3 w-3" />}
                      {c.leadScore}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.campaigns}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.lastActivity}</td>
                  <td className="px-4 py-3"><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-border/60 p-3 text-sm text-muted-foreground">
          <div>Showing 1–{list.length} of {totalCount.toLocaleString()}</div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm"><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="outline" size="sm">1</Button>
            <Button variant="ghost" size="sm">2</Button>
            <Button variant="ghost" size="sm">3</Button>
            <Button variant="outline" size="sm"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </Card>
      <SegmentBuilder open={segOpen} onOpenChange={setSegOpen} />
    </div>
  );
}
