"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { drafts as initialDrafts } from "@/lib/mock";
import { FileText, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ContentDraftsPage() {
  const [draftList, setDraftList] = useState(initialDrafts);

  const handleEdit = (title: string) => {
    toast.success(`Loading "${title}" into post generator workspace`);
  };

  const handleDelete = (id: string, title: string) => {
    setDraftList((prev) => prev.filter((d) => d.id !== id));
    toast.success(`Draft "${title}" deleted successfully`);
  };

  return (
    <div className="space-y-3">
      {draftList.map((d) => (
        <Card key={d.id} className="border-border/60">
          <CardContent className="flex items-center justify-between p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-muted text-muted-foreground">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold">{d.title}</div>
                <div className="text-xs text-muted-foreground">
                  {d.words} words · Updated {d.updatedAt}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge 
                variant="outline" 
                className={
                  d.status === "Published" 
                    ? "border-success/40 text-success bg-success/5" 
                    : d.status === "Scheduled" 
                      ? "border-primary/40 text-primary bg-primary/5" 
                      : "bg-muted"
                }
              >
                {d.status}
              </Badge>
              <Button size="sm" variant="outline" onClick={() => handleEdit(d.title)}>
                <Edit className="h-3.5 w-3.5 mr-1" /> Edit
              </Button>
              <Button 
                size="icon" 
                variant="ghost" 
                onClick={() => handleDelete(d.id, d.title)}
                className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                aria-label="Delete draft"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
