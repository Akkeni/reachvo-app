"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Mail, Users, Send, CalendarDays, ArrowRight, BookOpen, CheckCircle2, Loader2, Circle,
} from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

type Status = "complete" | "in_progress" | "pending";
type Step = {
  n: number;
  title: string;
  desc: string;
  icon: React.ComponentType<any>;
  iconClass: string;
  status: Status;
  cta: string;
  to: string;
};

const STEPS: Step[] = [
  { n: 1, title: "Connect your LinkedIn", desc: "Link your LinkedIn account via secure cookie authentication to enable outreach.", icon: Linkedin, iconClass: "bg-blue-500/15 text-blue-500", status: "complete", cta: "Manage Accounts", to: "/settings/accounts" },
  { n: 2, title: "Set up email sending", desc: "Connect Gmail, Outlook, or custom SMTP to send cold emails.", icon: Mail, iconClass: "bg-orange-500/15 text-orange-500", status: "complete", cta: "Manage Accounts", to: "/settings/accounts" },
  { n: 3, title: "Add your first contacts", desc: "Import a CSV or manually add LinkedIn prospects to your contact database.", icon: Users, iconClass: "bg-violet-500/15 text-violet-500", status: "pending", cta: "Go to Contacts", to: "/crm/contacts" },
  { n: 4, title: "Launch an outreach campaign", desc: "Build a multi-step LinkedIn + Email sequence to start reaching prospects automatically.", icon: Send, iconClass: "bg-indigo-500/15 text-indigo-500", status: "pending", cta: "Create Campaign", to: "/outreach/campaigns/new" },
  { n: 5, title: "Plan your content", desc: "Schedule your first LinkedIn post using AI-generated hooks from your niche.", icon: CalendarDays, iconClass: "bg-emerald-500/15 text-emerald-500", status: "pending", cta: "Open Social Planner", to: "/social/compose" },
];

const STATUS = {
  complete: { label: "Complete", icon: CheckCircle2, class: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  in_progress: { label: "In Progress", icon: Loader2, class: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  pending: { label: "Pending", icon: Circle, class: "border-border bg-muted/60 text-muted-foreground" },
} as const;

export default function LaunchpadPage() {
  const done = STEPS.filter((s) => s.status === "complete").length;
  const pct = (done / STEPS.length) * 100;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Welcome to <span className="bg-gradient-primary bg-clip-text text-transparent">Reachvo</span> 👋
        </h1>
        <p className="text-muted-foreground">
          Complete these steps to activate your workspace and start your first outreach campaign.
        </p>
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{done} of {STEPS.length} steps complete</span>
            <span className="text-muted-foreground">{Math.round(pct)}%</span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>
      </div>

      <div className="space-y-3">
        {STEPS.map((s) => {
          const st = STATUS[s.status];
          const StatusIcon = st.icon;
          const LinkIcon = s.icon;
          return (
            <Card key={s.n} className={cn("border-border/60 transition", s.status === "complete" && "bg-muted/30")}>
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">
                  {s.n}
                </div>
                <div className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-lg", s.iconClass)}>
                  <LinkIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-sm font-semibold">{s.title}</div>
                    <Badge variant="outline" className={cn("gap-1 text-[10px]", st.class)}>
                      <StatusIcon className={cn("h-3 w-3", s.status === "in_progress" && "animate-spin")} />
                      {st.label}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
                </div>
                <Button
                  asChild
                  variant={s.status === "complete" ? "outline" : "default"}
                  className={cn(s.status !== "complete" && "bg-gradient-primary text-primary-foreground")}
                >
                  <Link href={s.to}>{s.cta} <ArrowRight className="ml-1 h-4 w-4" /></Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-4 border-t border-border/60 pt-6">
        <Card className="w-full border-border/60 bg-gradient-primary/5">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="grid h-10 w-10 place-items-center rounded-md bg-gradient-primary text-primary-foreground">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-semibold">Need help?</div>
              <p className="text-sm text-muted-foreground">Read our Quick Start Guide to get up and running in under 10 minutes.</p>
            </div>
            <Button variant="outline" asChild>
              <a href="#" target="_blank" rel="noopener noreferrer">Open guide <ArrowRight className="ml-1 h-4 w-4" /></a>
            </Button>
          </CardContent>
        </Card>
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground hover:underline">
          Skip setup
        </Link>
      </div>
    </div>
  );
}
