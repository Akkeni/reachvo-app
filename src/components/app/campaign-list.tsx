import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

type Campaign = {
  id: string;
  name: string;
  channel: string;
  status: string;
  sent: number;
  replied: number;
  replyRate: number;
  prospects: number;
};

export function CampaignList({ campaigns }: { campaigns: Campaign[] }) {
  return (
    <Card className="border-border/60">
      <CardContent className="p-0">
        <ul className="divide-y divide-border/60">
          {campaigns.map((c) => (
            <li key={c.id}>
              <Link href={`/outreach/campaigns/${c.id}`} className="flex items-center justify-between p-4 hover:bg-muted/30 w-full text-left">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{c.channel}</Badge>
                    <Badge className={
                      c.status === "Active" ? "bg-success/15 text-success" :
                      c.status === "Paused" ? "bg-warning/15 text-warning" :
                      "bg-muted text-muted-foreground"
                    }>{c.status}</Badge>
                  </div>
                  <div className="mt-1.5 truncate text-sm font-semibold text-foreground">{c.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {c.prospects.toLocaleString()} prospects · {c.sent.toLocaleString()} sent · {c.replied} replied
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-sm font-semibold">{c.replyRate}%</div>
                    <div className="text-[10px] uppercase text-muted-foreground">reply rate</div>
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Open campaign" asChild>
                    <span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </span>
                  </Button>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
