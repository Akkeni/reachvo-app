"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { Plus, X, Check } from "lucide-react";

const DEFAULT_TAGS = ["Hot Lead", "Enterprise", "SaaS", "Founder", "Decision Maker", "Cold"];

function scoreColor(s: number) {
  if (s >= 70) return "text-emerald-500";
  if (s >= 40) return "text-amber-500";
  return "text-red-500";
}

export default function NewContactPage() {
  const router = useRouter();
  const [tags, setTags] = useState<string[]>([]);
  const [allTags, setAllTags] = useState<string[]>(DEFAULT_TAGS);
  const [score, setScore] = useState(50);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState<null | "another" | "view">(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    title: "",
    location: "",
    linkedin: "",
    twitter: "",
    website: "",
    linkedinStatus: "not_connected",
    source: "",
    notes: "",
  });

  function toggleTag(t: string) {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }
  
  function createTag() {
    const v = search.trim();
    if (!v || allTags.includes(v)) return;
    setAllTags((p) => [...p, v]);
    setTags((p) => [...p, v]);
    setSearch("");
  }

  async function submit(mode: "another" | "view") {
    if (!form.firstName || !form.lastName || !form.email || !form.source) {
      toast.error("Please fill all required fields");
      return;
    }
    
    setSaving(mode);

    try {
      const res = await fetch("/api/crm/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          score,
          tags,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast.success("Contact created successfully");
        if (mode === "view") {
          router.push("/crm/contacts");
        } else {
          setForm({
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
            company: "",
            title: "",
            location: "",
            linkedin: "",
            twitter: "",
            website: "",
            linkedinStatus: "not_connected",
            source: "",
            notes: "",
          });
          setTags([]);
          setScore(50);
        }
      } else {
        toast.error(data.error || "Failed to create contact");
      }
    } catch (err) {
      console.error("Submission error:", err);
      toast.error("Failed to submit form");
    } finally {
      setSaving(null);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => 
    setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="space-y-6">
      <PageHeader title="Add Contact" description="Add a new contact to your CRM" />

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Basic Information</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>First Name <span className="text-destructive">*</span></Label><Input value={form.firstName} onChange={set("firstName")} /></div>
          <div className="space-y-1.5"><Label>Last Name <span className="text-destructive">*</span></Label><Input value={form.lastName} onChange={set("lastName")} /></div>
          <div className="space-y-1.5"><Label>Email <span className="text-destructive">*</span></Label><Input type="email" value={form.email} onChange={set("email")} /></div>
          <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={set("phone")} /></div>
          <div className="space-y-1.5"><Label>Company</Label><Input value={form.company} onChange={set("company")} /></div>
          <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={set("title")} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Location</Label><Input value={form.location} onChange={set("location")} /></div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Social Profiles</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5"><Label>LinkedIn URL</Label><Input placeholder="linkedin.com/in/…" value={form.linkedin} onChange={set("linkedin")} /></div>
          <div className="space-y-1.5"><Label>Twitter</Label><Input placeholder="@handle" value={form.twitter} onChange={set("twitter")} /></div>
          <div className="space-y-1.5"><Label>Website</Label><Input placeholder="https://" value={form.website} onChange={set("website")} /></div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Classification</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <Badge key={t} variant="outline" className="gap-1">
                  {t}
                  <button onClick={() => toggleTag(t)} className="ml-1 rounded hover:bg-muted"><X className="h-3 w-3" /></button>
                </Badge>
              ))}
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-6 gap-1 px-2 text-xs"><Plus className="h-3 w-3" /> Add tag</Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search or create…" value={search} onValueChange={setSearch} />
                    <CommandList>
                      <CommandEmpty>
                        <button onClick={createTag} className="flex w-full items-center gap-2 px-2 py-1.5 text-sm hover:bg-muted">
                          <Plus className="h-3.5 w-3.5" /> Create "{search}"
                        </button>
                      </CommandEmpty>
                      <CommandGroup>
                        {allTags.map((t) => (
                          <CommandItem key={t} onSelect={() => toggleTag(t)}>
                            <Check className={cn("mr-2 h-4 w-4", tags.includes(t) ? "opacity-100" : "opacity-0")} />
                            {t}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                      {search.trim() && !allTags.includes(search.trim()) && (
                        <div className="border-t border-border/60 p-1">
                          <button onClick={createTag} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted">
                            <Plus className="h-3.5 w-3.5" /> Create "{search.trim()}"
                          </button>
                        </div>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>LinkedIn Status</Label>
              <Select value={form.linkedinStatus} onValueChange={(v) => setForm((p) => ({ ...p, linkedinStatus: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="connected">Connected</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="not_connected">Not Connected</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between"><Label>Lead Score</Label><span className={cn("text-sm font-semibold", scoreColor(score))}>{score}</span></div>
              <Slider value={[score]} onValueChange={(v) => setScore(v[0])} max={100} step={1} />
            </div>
          </div>

          <div className="space-y-1.5"><Label>Notes</Label><Textarea rows={4} value={form.notes} onChange={set("notes")} /></div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Source</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-1.5 max-w-md">
            <Label>Source <span className="text-destructive">*</span></Label>
            <Select value={form.source} onValueChange={(v) => setForm((p) => ({ ...p, source: v }))}>
              <SelectTrigger><SelectValue placeholder="Where did this contact come from?" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
                <SelectItem value="email">Email Import</SelectItem>
                <SelectItem value="api">API</SelectItem>
                <SelectItem value="manual">Manual Entry</SelectItem>
                <SelectItem value="csv">CSV Import</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => router.push("/crm/contacts")}>Cancel</Button>
        <Button variant="outline" disabled={saving !== null} onClick={() => submit("another")}>{saving === "another" ? "Saving…" : "Save & Add Another"}</Button>
        <Button className="bg-gradient-primary text-primary-foreground" disabled={saving !== null} onClick={() => submit("view")}>{saving === "view" ? "Saving…" : "Save & View"}</Button>
      </div>
    </div>
  );
}
