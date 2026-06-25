"use client";

import { useState, use } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { StatCard } from "@/components/app/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Flame, Mail, Phone, MapPin, Plus, MessageSquare, Send, Briefcase, FileText } from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { contacts, timelineEvents } from "@/lib/crm-mock";

export default function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const c = contacts.find((x) => x.id === id) ?? contacts[0];
  const [note, setNote] = useState("");

  if (!c) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-lg font-semibold">Contact not found</h2>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="border-border/60 lg:col-span-1">
        <CardContent className="space-y-5 p-6">
          <div className="flex flex-col items-center text-center">
            <Avatar className="h-20 w-20"><AvatarFallback className="bg-gradient-primary text-lg text-primary-foreground">{c.initials}</AvatarFallback></Avatar>
            <h2 className="mt-3 text-lg font-semibold">{c.name}</h2>
            <p className="text-sm text-muted-foreground">{c.title} · {c.company}</p>
          </div>
          <Button variant="outline" className="w-full border-blue-500/40 text-blue-600 dark:text-blue-400"><Linkedin className="mr-1 h-4 w-4" /> View on LinkedIn</Button>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge className="bg-success/15 text-success">{c.linkedinStatus.replace("_", " ")}</Badge>
            <Badge variant="outline" className="gap-1 border-amber-500/40 text-amber-600 dark:text-amber-400"><Flame className="h-3 w-3" /> Score {c.leadScore}</Badge>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" /> {c.email}</div>
            <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" /> {c.phone}</div>
            <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" /> {c.location}</div>
          </div>
          <div className="space-y-2">
            <Button className="w-full bg-gradient-primary text-primary-foreground"><Send className="mr-1 h-4 w-4" /> Add to Campaign</Button>
            <Button variant="outline" className="w-full"><Plus className="mr-1 h-4 w-4" /> Create Deal</Button>
          </div>
        </CardContent>
      </Card>

      <div className="lg:col-span-2">
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
            <TabsTrigger value="deals">Deals</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Messages sent" value="4" icon={Send} />
              <StatCard label="Replies" value="2" icon={MessageSquare} delta={50} />
              <StatCard label="Days in pipeline" value="14" icon={Briefcase} />
            </div>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-base">Add a note</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Textarea placeholder="Quick note about this contact..." value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="flex justify-end"><Button size="sm">Save note</Button></div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="timeline">
            <Card className="border-border/60">
              <CardContent className="p-6">
                <ol className="relative space-y-5 border-l border-border/60 pl-6">
                  {timelineEvents.map((e) => (
                    <li key={e.id} className="relative">
                      <span className="absolute -left-[31px] grid h-6 w-6 place-items-center rounded-full border border-border/60 bg-card text-muted-foreground">
                        <e.icon className="h-3 w-3" />
                      </span>
                      <div className="text-sm">{e.text}</div>
                      <div className="text-xs text-muted-foreground">{e.time}</div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="campaigns" className="space-y-3">
            {["Q1 SaaS founders — connect + value", "Cold outbound — marketing leaders"].map((n, i) => (
              <Card key={n} className="border-border/60">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <div className="font-medium">{n}</div>
                    <div className="text-xs text-muted-foreground">Step {i + 2} of 5 · {i === 0 ? "LinkedIn message" : "Email follow-up"}</div>
                  </div>
                  <Badge className="bg-success/15 text-success">Active</Badge>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="deals">
            <Card className="border-border/60">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Linear — annual Pro</div>
                    <div className="text-xs text-muted-foreground">Close date: Jul 14 · 70% probability</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold">$8,500</div>
                    <Badge variant="outline">Proposal Sent</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes" className="space-y-3">
            {[
              { author: "AR", text: "Sarah is the budget owner — confirmed on call.", time: "3d ago" },
              { author: "JK", text: "Send the deliverability one-pager before next touch.", time: "1w ago" },
            ].map((n, i) => (
              <Card key={i} className="border-border/60">
                <CardContent className="flex items-start gap-3 p-4">
                  <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{n.author}</AvatarFallback></Avatar>
                  <div className="flex-1">
                    <div className="text-sm">{n.text}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{n.time}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
            <Card className="border-border/60">
              <CardContent className="space-y-3 p-4">
                <Textarea placeholder="Add a note..." />
                <div className="flex justify-end"><Button size="sm"><FileText className="mr-1 h-4 w-4" /> Add note</Button></div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
