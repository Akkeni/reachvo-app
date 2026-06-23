"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { invoices } from "@/lib/mock";
import { toast } from "sonner";

function Bar({ label, used, total }: { label: string; used: number; total: number | string }) {
  const pct = typeof total === "number" ? Math.min(100, (used / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground">
          {used.toLocaleString()} / {typeof total === "number" ? total.toLocaleString() : total}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-gradient-primary" style={{ width: `${pct || 30}%` }} />
      </div>
    </div>
  );
}

export default function BillingSettingsPage() {
  const handleUpgrade = () => {
    toast.success("Redirecting to Stripe Checkout for subscription upgrade...");
  };

  const handleCancel = () => {
    toast.error("Please contact support at support@reachvo.com to cancel your subscription.");
  };

  return (
    <div className="space-y-6">
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Current plan</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold">Pro</span>
                <Badge className="bg-gradient-primary text-primary-foreground">$49/mo</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Renews on July 22, 2026</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleCancel}>Cancel</Button>
              <Button onClick={handleUpgrade} className="bg-gradient-primary text-primary-foreground">
                Upgrade to Agency
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>This month's usage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Bar label="AI generations" used={482} total="Unlimited" />
          <Bar label="LinkedIn campaigns" used={3} total={5} />
          <Bar label="Email campaigns" used={2} total={5} />
          <Bar label="Warmup inboxes" used={2} total={2} />
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Invoice history</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-2 py-2">Invoice</th>
                <th className="px-2 py-2">Date</th>
                <th className="px-2 py-2">Amount</th>
                <th className="px-2 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id} className="border-t border-border/60">
                  <td className="px-2 py-3 font-mono text-xs">{i.id}</td>
                  <td className="px-2 py-3">{i.date}</td>
                  <td className="px-2 py-3">{i.amount}</td>
                  <td className="px-2 py-3 font-medium">
                    <Badge className="bg-success/15 text-success hover:bg-success/15 border-0">{i.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
