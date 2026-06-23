import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  BarChart3,
  Flame,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  Check,
} from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { plans } from "@/lib/mock";

export const metadata: Metadata = {
  title: "Reachvo — AI LinkedIn growth, viral content & outreach",
  description: "Reachvo is the premium AI workspace for LinkedIn growth, viral content discovery, multichannel outreach, and email deliverability.",
  openGraph: {
    title: "Reachvo — Grow on LinkedIn. Convert with outreach.",
    description: "One workspace for LinkedIn intelligence, viral discovery, AI writing, campaigns, and warmup.",
  },
};

const features = [
  { icon: Linkedin, title: "LinkedIn Intelligence", desc: "Profile analytics, audience growth, engagement & competitor tracking." },
  { icon: Flame, title: "Viral Finder", desc: "Discover what's working right now across creators, topics & industries." },
  { icon: Sparkles, title: "AI Content Assistant", desc: "Hooks, posts, and rewrites tuned to your voice — in seconds." },
  { icon: Send, title: "LinkedIn Outreach", desc: "Personalized sequences, smart follow-ups, full reply tracking." },
  { icon: Mail, title: "Email Campaigns", desc: "Multichannel sequences with native deliverability protection." },
  { icon: ShieldCheck, title: "Email Warmup", desc: "Automatically warm inboxes, boost sender reputation & inbox placement." },
];

const logos = ["LINEAR", "NOTION", "LOOM", "VERCEL", "PITCH", "RAYCAST"];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "var(--gradient-hero)" }} />
        <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 md:pt-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
              Phase 1 — Now in early access
            </Badge>
            <h1 className="mt-5 text-balance text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Grow on LinkedIn. <span className="text-gradient">Convert with outreach.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base text-muted-foreground md:text-lg">
              Reachvo is the premium AI workspace that unifies LinkedIn intelligence, viral content
              discovery, multichannel outreach, and email deliverability — built for creators, founders,
              and revenue teams.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild className="bg-gradient-primary text-primary-foreground shadow-elegant hover:opacity-90">
                <Link href="/signup">Start free <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/features">See features</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">No credit card. Free forever plan. 7-day Pro trial.</p>
          </div>

          {/* Product mockup */}
          <div className="relative mx-auto mt-14 max-w-5xl">
            <div className="rounded-2xl border border-border/60 bg-card shadow-elegant">
              <div className="flex items-center gap-1.5 border-b border-border/60 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                <span className="ml-3 text-xs text-muted-foreground">app.reachvo.com / dashboard</span>
              </div>
              <div className="grid grid-cols-12 gap-0">
                <div className="col-span-3 hidden border-r border-border/60 bg-sidebar p-3 md:block">
                  {["Dashboard", "LinkedIn", "Viral Finder", "AI Content", "Campaigns", "Warmup", "Analytics"].map((l, i) => (
                    <div key={l} className={`mb-1 rounded-md px-3 py-2 text-xs ${i === 0 ? "bg-sidebar-accent text-foreground" : "text-muted-foreground"}`}>
                      {l}
                    </div>
                  ))}
                </div>
                <div className="col-span-12 p-5 md:col-span-9">
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      ["Followers", "12.8k", "+4.2%"],
                      ["Impressions", "184k", "+18%"],
                      ["Reply rate", "14.7%", "+2.1%"],
                      ["Deliverability", "94", "+3"],
                    ].map(([l, v, d]) => (
                      <div key={l} className="rounded-lg border border-border/60 bg-background/40 p-3">
                        <div className="text-[10px] uppercase text-muted-foreground">{l}</div>
                        <div className="mt-1 text-lg font-semibold">{v}</div>
                        <div className="text-[10px] text-success">{d}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="col-span-2 h-44 rounded-lg border border-border/60 bg-gradient-to-br from-primary/10 to-accent/5" />
                    <div className="h-44 rounded-lg border border-border/60 bg-card" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Logos */}
      <section className="border-y border-border/60 bg-muted/30 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-center text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Trusted by operators at
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm font-semibold tracking-widest text-muted-foreground/70">
            {logos.map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Everything you need to grow & convert</h2>
          <p className="mt-3 text-muted-foreground">
            Six powerful modules. One workspace. Designed to replace your scattered LinkedIn, outreach, and warmup tools.
          </p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <Card key={f.title} className="border-border/60 transition hover:shadow-elegant">
              <CardContent className="p-6">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-primary text-primary-foreground">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Workflow */}
      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">A complete growth loop</h2>
            <p className="mt-3 text-muted-foreground">From discovery to deal — one connected workflow.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              ["1. Discover", "Find viral hooks & trending topics in your niche.", Flame],
              ["2. Create", "Generate posts & sequences with AI in your voice.", Sparkles],
              ["3. Reach", "Run multichannel LinkedIn + email campaigns.", Send],
              ["4. Measure", "Track growth, replies & deliverability in one dashboard.", BarChart3],
            ].map(([t, d, Icon]: any) => (
              <div key={t} className="rounded-xl border border-border/60 bg-card p-6">
                <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/15 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Simple pricing. Serious results.</h2>
          <p className="mt-3 text-muted-foreground">Start free. Upgrade when you're ready to scale.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <Card
              key={p.id}
              className={`relative border-border/60 ${p.highlighted ? "border-primary/60 shadow-elegant" : ""}`}
            >
              {p.highlighted ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              ) : null}
              <CardContent className="p-6">
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-bold">${p.price}</span>
                  <span className="text-sm text-muted-foreground">/mo</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 flex-none text-success" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className={`mt-6 w-full ${p.highlighted ? "bg-gradient-primary text-primary-foreground" : ""}`}
                  variant={p.highlighted ? "default" : "outline"}
                >
                  <Link href="/signup">{p.cta}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Ready to grow with Reachvo?</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Join thousands of creators, founders, and revenue teams scaling LinkedIn and outbound with one workspace.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild className="bg-gradient-primary text-primary-foreground shadow-elegant">
              <Link href="/signup">Start free</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/contact">Book a demo</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
