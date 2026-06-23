"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarSeries, Donut } from "@/components/app/charts";
import { deliverabilitySeries } from "@/lib/mock";

export default function Deliverability() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="border-border/60 lg:col-span-2">
        <CardHeader>
          <CardTitle>Inbox placement (14d)</CardTitle>
        </CardHeader>
        <CardContent>
          <BarSeries
            data={deliverabilitySeries}
            keys={[
              { key: "inbox", color: "var(--success)", label: "Inbox" },
              { key: "promotions", color: "var(--warning)", label: "Promotions" },
              { key: "spam", color: "var(--destructive)", label: "Spam" },
            ]}
          />
        </CardContent>
      </Card>
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Placement breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Donut
            data={[
              { name: "Inbox", value: 82 },
              { name: "Promotions", value: 14 },
              { name: "Spam", value: 4 },
            ]}
            colors={["var(--success)", "var(--warning)", "var(--destructive)"]}
          />
          <div className="mt-4 space-y-1.5 text-sm">
            <Row label="Inbox" value="82%" color="var(--success)" />
            <Row label="Promotions" value="14%" color="var(--warning)" />
            <Row label="Spam" value="4%" color="var(--destructive)" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
        {label}
      </div>
      <span className="text-muted-foreground">{value}</span>
    </div>
  );
}
