import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { integrations } from "@/lib/mock";

export const metadata: Metadata = {
  title: "Integrations — Reachvo",
  description: "Connect LinkedIn, Gmail, Outlook, Stripe, OpenAI and more to Reachvo.",
  openGraph: {
    title: "Reachvo Integrations",
    description: "Native integrations with LinkedIn, Gmail, Outlook, Stripe, OpenAI and more.",
  },
};

export default function Integrations() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Connect your stack</h1>
        <p className="mt-4 text-muted-foreground">Reachvo plays nicely with the tools you already use.</p>
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {integrations.map((i) => (
          <Card key={i.id} className="border-border/60 transition hover:shadow-elegant">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-muted text-foreground font-semibold uppercase">
                  {i.name.slice(0, 2)}
                </div>
                <Badge variant={i.status === "Connected" ? "default" : "outline"} className={i.status === "Connected" ? "bg-success/15 text-success border-success/30" : ""}>
                  {i.status}
                </Badge>
              </div>
              <h3 className="mt-4 text-base font-semibold">{i.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{i.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
