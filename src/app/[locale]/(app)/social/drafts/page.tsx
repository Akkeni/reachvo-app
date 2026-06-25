"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Calendar, ArrowRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { drafts } from "@/lib/mock";
import { scheduledPosts } from "@/lib/crm-mock";
import { toast } from "sonner";

export default function DraftsPage() {
  const handleDeleteDraft = (title: string) => {
    toast.success(`Draft "${title}" deleted`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left Column: Scheduled Posts */}
      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" /> Upcoming Scheduled
          </CardTitle>
          <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs text-primary">
            <Link href="/social/calendar">
              Visual Calendar <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {scheduledPosts.filter((p) => p.status === "scheduled").length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">
              No scheduled posts. Go to Compose to schedule one.
            </div>
          ) : (
            scheduledPosts
              .filter((p) => p.status === "scheduled")
              .map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col gap-2 p-4 rounded-lg border border-border/60 bg-muted/20 hover:border-primary/20 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <Badge className="bg-blue-500/15 text-[10px] text-blue-600 dark:text-blue-400">
                      Jun {p.date}, 9:00am
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      LinkedIn
                    </Badge>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground line-clamp-3">
                    {p.content}
                  </p>
                </div>
              ))
          )}
        </CardContent>
      </Card>

      {/* Right Column: Drafts */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> Saved Drafts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {drafts.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">
              No drafts saved yet.
            </div>
          ) : (
            drafts.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between p-4 rounded-lg border border-border/60 bg-muted/20 hover:border-primary/20 transition-all gap-4"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {d.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {d.words} words · Updated {d.updatedAt}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs"
                    onClick={() => {
                      navigator.clipboard?.writeText(d.title);
                      toast.success("Draft content copied. Open Compose to edit.");
                    }}
                  >
                    Open
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                    onClick={() => handleDeleteDraft(d.title)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
