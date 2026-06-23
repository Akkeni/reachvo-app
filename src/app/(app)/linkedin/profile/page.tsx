"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { growthSeries } from "@/lib/mock";
import dynamic from "next/dynamic";

const AreaSeries = dynamic(
  () => import("@/components/app/charts").then((mod) => mod.AreaSeries),
  { ssr: false }
);

export default function LinkedInProfilePage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/60">
          <CardContent className="p-6 text-center">
            <Avatar className="mx-auto h-16 w-16">
              <AvatarFallback className="bg-gradient-primary text-primary-foreground">AR</AvatarFallback>
            </Avatar>
            <h2 className="mt-3 text-lg font-semibold">Alex Rivera</h2>
            <p className="text-sm text-muted-foreground">Founder · Reachvo · Building the AI workspace for B2B growth</p>
            <div className="mt-4 grid grid-cols-3 divide-x divide-border/60 text-center">
              <div>
                <div className="text-lg font-semibold">12,842</div>
                <div className="text-xs text-muted-foreground">Followers</div>
              </div>
              <div>
                <div className="text-lg font-semibold">1,820</div>
                <div className="text-xs text-muted-foreground">Connections</div>
              </div>
              <div>
                <div className="text-lg font-semibold">312</div>
                <div className="text-xs text-muted-foreground">Posts</div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {["LinkedIn", "Founder", "SaaS", "AI"].map((t) => (
                <Badge key={t} variant="outline">{t}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60 lg:col-span-2">
          <CardHeader>
            <CardTitle>Audience growth</CardTitle>
          </CardHeader>
          <CardContent>
            <AreaSeries data={growthSeries} dataKey="followers" label="Followers" />
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Audience breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { title: "Top industries", items: [["SaaS / Software", 38], ["Marketing", 22], ["Consulting", 14], ["Finance", 11], ["Other", 15]] },
              { title: "Top roles", items: [["Founder / CEO", 28], ["Marketing", 24], ["Sales", 18], ["Product", 14], ["Other", 16]] },
              { title: "Top countries", items: [["United States", 41], ["United Kingdom", 14], ["India", 11], ["Germany", 8], ["Other", 26]] },
            ].map((g) => (
              <div key={g.title}>
                <div className="text-sm font-semibold">{g.title}</div>
                <div className="mt-2 space-y-2">
                  {g.items.map(([label, pct]: any) => (
                    <div key={label}>
                      <div className="flex items-center justify-between text-xs">
                        <span>{label}</span>
                        <span className="text-muted-foreground">{pct}%</span>
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-muted">
                        <div className="h-1.5 rounded-full bg-gradient-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
