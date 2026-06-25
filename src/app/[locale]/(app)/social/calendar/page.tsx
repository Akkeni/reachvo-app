"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Info } from "lucide-react";
import { scheduledPosts } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";
import Link from "next/link";

const statusClasses: Record<string, string> = {
  draft: "bg-muted text-foreground",
  scheduled: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  published: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  failed: "bg-red-500/15 text-red-600 dark:text-red-400",
};
const dotClasses: Record<string, string> = { draft: "bg-muted-foreground", scheduled: "bg-blue-500", published: "bg-emerald-500", failed: "bg-red-500" };

const appointments: { date: number; title: string; time: string }[] = [
  { date: 4, title: "Team Standup", time: "9:00am" },
  { date: 9, title: "Pipeline Review", time: "2:00pm" },
  { date: 17, title: "Customer Call · Linear", time: "11:30am" },
  { date: 24, title: "Investor Update", time: "4:00pm" },
];

export default function CalendarPage() {
  const isCalendarConnected = false;
  const [showAppointments, setShowAppointments] = useState(true);
  // June 2025: Jun 1 is Sunday, 30 days
  const days = Array.from({ length: 35 }, (_, i) => {
    const day = i - 0 + 1; // Jun 1 = index 0
    return day >= 1 && day <= 30 ? day : null;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 rounded-md border border-border/60 px-3 py-1.5 text-xs bg-background">
          <Switch id="appts" checked={showAppointments} onCheckedChange={setShowAppointments} />
          <label htmlFor="appts" className="cursor-pointer font-medium">Show Appointments</label>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon"><ChevronLeft className="h-4 w-4" /></Button>
          <div className="px-2 text-sm font-medium">June 2025</div>
          <Button variant="outline" size="icon"><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-border/60 p-0.5 text-xs bg-background">
            <button className="rounded bg-primary px-2 py-1 text-primary-foreground">Month</button>
            <button className="px-2 py-1 text-muted-foreground">Week</button>
            <button className="px-2 py-1 text-muted-foreground">List</button>
          </div>
          <Button className="bg-gradient-primary text-primary-foreground"><Plus className="mr-1 h-4 w-4" /> New Post</Button>
        </div>
      </div>

      {!isCalendarConnected && (
        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardContent className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <CalendarDays className="h-4 w-4" />
              </div>
              <div className="text-sm">
                <div className="font-semibold">Connect your calendar</div>
                <div className="text-xs text-muted-foreground">Link Google or Outlook to see meetings alongside your content schedule.</div>
              </div>
            </div>
            <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground">
              <Link href="/settings/accounts">Connect Calendar</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="grid grid-cols-7 border-b border-border/60 text-xs uppercase text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="border-r border-border/60 px-2 py-2 last:border-0">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d, i) => {
              const posts = d ? scheduledPosts.filter((p) => p.date === d) : [];
              const dayAppts = d && showAppointments ? appointments.filter((a) => a.date === d) : [];
              return (
                <div key={i} className={cn("group min-h-[110px] border-b border-r border-border/60 p-1.5 last:border-r-0", !d && "bg-muted/30")}>
                  {d && (
                    <>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium">{d}</span>
                        <button className="opacity-0 transition-opacity group-hover:opacity-100"><Plus className="h-3 w-3 text-muted-foreground" /></button>
                      </div>
                      <div className="space-y-1">
                        {dayAppts.map((a, idx) => (
                          <div key={idx} className="flex items-center gap-1 truncate rounded px-1.5 py-1 text-[11px] bg-amber-500/15 text-amber-700 dark:text-amber-400">
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                            <span className="truncate">{a.title} · {a.time}</span>
                          </div>
                        ))}
                        {posts.map((p) => (
                          <Popover key={p.id}>
                            <PopoverTrigger asChild>
                              <button className={cn("flex w-full items-center gap-1 truncate rounded px-1.5 py-1 text-left text-[11px]", statusClasses[p.status])}>
                                <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClasses[p.status])} />
                                <span className="truncate">{p.content}</span>
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-72 space-y-2">
                              <Badge className={statusClasses[p.status]}>{p.status}</Badge>
                              <p className="text-sm">{p.content}</p>
                              <div className="text-xs text-muted-foreground">{p.account} · Jun {p.date}</div>
                              <div className="flex gap-2 pt-1">
                                <Button size="sm" variant="outline" className="flex-1">Edit</Button>
                                <Button size="sm" variant="ghost" className="text-red-500">Delete</Button>
                              </div>
                            </PopoverContent>
                          </Popover>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-border/60 px-4 py-3 text-xs text-muted-foreground bg-muted/20">
            <Info className="h-3.5 w-3.5" />
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Published</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500" /> Scheduled</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted-foreground" /> Draft</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> Meeting</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader><CardTitle className="text-base">Upcoming Scheduled</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {scheduledPosts.filter((p) => p.status === "scheduled").slice(0, 3).map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-md border border-border/60 p-3 text-sm">
              <div className="min-w-0 flex-1 truncate">{p.content}</div>
              <div className="ml-3 flex items-center gap-2 text-xs text-muted-foreground">
                <span>Jun {p.date}</span>
                <Badge className={statusClasses[p.status]}>{p.status}</Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
