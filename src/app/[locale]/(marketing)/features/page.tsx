import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Flame, Sparkles, Send, Mail, ShieldCheck, BarChart3, Check } from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";

export const metadata: Metadata = {
  title: "Features — Reachvo",
  description: "LinkedIn intelligence, viral content, AI writing, outreach, warmup, and analytics — explore every Reachvo module.",
  openGraph: {
    title: "Reachvo Features",
    description: "Everything in one premium workspace for LinkedIn growth and outreach.",
  },
};

const modules = [
  { icon: Linkedin, title: "LinkedIn Intelligence", desc: "Deep analytics on your profile, audience, engagement, and competitors.", bullets: ["Profile & audience analytics", "Engagement & content tracking", "Competitor benchmarks", "Industry trend monitoring", "AI growth recommendations"] },
  { icon: Flame, title: "Viral Finder", desc: "Discover what's working right now — across creators, niches, and topics.", bullets: ["Viral post discovery", "Trending topic radar", "Hook library", "Industry & creator filters", "Save & remix posts"] },
  { icon: Sparkles, title: "AI Content Assistant", desc: "Hooks, posts, and rewrites tuned to your voice in seconds.", bullets: ["AI hook generator", "LinkedIn post generator", "Content idea engine", "Tone customization", "Drafts library"] },
  { icon: Send, title: "LinkedIn Outreach", desc: "Personalized sequences with smart follow-ups and full reply tracking.", bullets: ["Campaign builder", "Prospect lists", "Connection requests + follow-ups", "Personalization variables", "Reply tracking & analytics"] },
  { icon: Mail, title: "Email Campaigns", desc: "Multichannel sequences with native deliverability protection.", bullets: ["Email sequences", "Personalization variables", "Smart follow-ups", "Reply tracking", "Campaign analytics"] },
  { icon: ShieldCheck, title: "Email Warmup", desc: "Automatically warm inboxes and protect sender reputation.", bullets: ["Warmup automation", "Deliverability score", "Sender reputation monitoring", "Inbox placement insights", "Spam risk alerts"] },
  { icon: BarChart3, title: "Unified Analytics", desc: "Content, growth, campaign and deliverability metrics in one view.", bullets: ["Content & growth analytics", "Campaign & outreach analytics", "Deliverability analytics", "AI recommendations", "Exportable reports"] },
];

export default function Features() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">A complete <span className="text-gradient">LinkedIn + outreach</span> stack</h1>
        <p className="mt-4 text-muted-foreground">Seven modules. Built to replace 5+ tools. Designed to feel like one.</p>
      </div>
      <div className="mt-14 space-y-6">
        {modules.map((m, i) => (
          <Card key={m.title} className="border-border/60">
            <CardContent className="grid items-center gap-8 p-8 md:grid-cols-2">
              <div className={i % 2 === 0 ? "" : "md:order-2"}>
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-primary text-primary-foreground">
                  <m.icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-2xl font-semibold">{m.title}</h2>
                <p className="mt-2 text-muted-foreground">{m.desc}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {m.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 flex-none text-success" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`relative h-64 rounded-xl border border-border/60 bg-gradient-to-br from-primary/10 to-accent/5 ${i % 2 === 0 ? "" : "md:order-1"}`}>
                <div className="absolute inset-4 rounded-lg border border-border/60 bg-card/60 backdrop-blur-sm" />
                <div className="absolute left-8 top-8 grid h-8 w-8 place-items-center rounded-md bg-gradient-primary text-primary-foreground">
                  <m.icon className="h-4 w-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="mt-16 text-center">
        <Button size="lg" asChild className="bg-gradient-primary text-primary-foreground shadow-elegant">
          <Link href="/signup">Try Reachvo free</Link>
        </Button>
      </div>
    </div>
  );
}
