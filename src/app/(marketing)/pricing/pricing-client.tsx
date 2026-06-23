"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Minus } from "lucide-react";
import { plans } from "@/lib/mock";
import { cn } from "@/lib/utils";

const compareRows = [
  ["LinkedIn accounts", "1", "1", "5"],
  ["Email inboxes", "—", "2", "10"],
  ["AI generations / month", "20", "Unlimited", "Unlimited"],
  ["Viral Finder", "Limited", "Full", "Full"],
  ["LinkedIn campaigns", "—", "5", "Unlimited"],
  ["Email campaigns", "—", "5", "Unlimited"],
  ["Email warmup", "—", "2 inboxes", "10 inboxes"],
  ["Advanced analytics", "—", "✓", "✓"],
  ["Workspace roles", "—", "—", "✓"],
  ["White-label reports", "—", "—", "✓"],
  ["Support", "Community", "Priority", "Dedicated CSM"],
];

const faqs = [
  ["Can I cancel anytime?", "Yes. Plans are month-to-month with no contracts."],
  ["Do you offer a free trial?", "Pro and Agency include a 7-day free trial — no credit card required."],
  ["What payment methods do you accept?", "All major credit cards via Stripe. Annual invoicing available on Agency."],
  ["Is my LinkedIn account safe?", "Reachvo runs activity within human-like limits and uses dedicated IPs to keep your account safe."],
  ["Do you offer discounts?", "Annual plans get 20% off. We also offer non-profit and student discounts — contact us."],
];

export default function PricingClient() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Plans for every stage of growth</h1>
        <p className="mt-4 text-muted-foreground">Start free. Upgrade when you're ready to scale.</p>
        <div className="mt-6 inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 p-1 text-sm">
          <button
            onClick={() => setAnnual(false)}
            className={cn("rounded-full px-4 py-1.5 cursor-pointer", !annual && "bg-background shadow-sm")}
          >Monthly</button>
          <button
            onClick={() => setAnnual(true)}
            className={cn("rounded-full px-4 py-1.5 cursor-pointer", annual && "bg-background shadow-sm")}
          >Annual <span className="ml-1 text-xs text-success">−20%</span></button>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {plans.map((p) => {
          const price = annual ? Math.round(p.price * 0.8) : p.price;
          return (
            <Card
              key={p.id}
              className={cn("relative border-border/60", p.highlighted && "border-primary/60 shadow-elegant")}
            >
              {p.highlighted ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                  Most popular
                </span>
              ) : null}
              <CardContent className="p-6">
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-bold">${price}</span>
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
                  className={cn("mt-6 w-full", p.highlighted && "bg-gradient-primary text-primary-foreground")}
                  variant={p.highlighted ? "default" : "outline"}
                >
                  <Link href="/signup">{p.cta}</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Compare */}
      <div className="mt-20">
        <h2 className="text-center text-2xl font-bold tracking-tight">Compare plans</h2>
        <div className="mt-8 overflow-x-auto rounded-xl border border-border/60">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="px-4 py-3 font-semibold">Feature</th>
                <th className="px-4 py-3 font-semibold">Free</th>
                <th className="px-4 py-3 font-semibold">Pro</th>
                <th className="px-4 py-3 font-semibold">Agency</th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((r) => (
                <tr key={r[0]} className="border-t border-border/60">
                  {r.map((c, i) => (
                    <td key={i} className={cn("px-4 py-3", i === 0 ? "font-medium" : "text-muted-foreground")}>
                      {c === "—" ? <Minus className="h-3.5 w-3.5" /> : c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div className="mx-auto mt-20 max-w-3xl">
        <h2 className="text-center text-2xl font-bold tracking-tight">Frequently asked questions</h2>
        <div className="mt-8 space-y-3">
          {faqs.map(([q, a]) => (
            <details key={q} className="group rounded-lg border border-border/60 bg-card p-5">
              <summary className="cursor-pointer list-none text-sm font-medium">
                {q}
              </summary>
              <p className="mt-2 text-sm text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
