"use client";

import { useState } from "react";
import { EmptyState } from "@/components/app/empty-state";
import { Bookmark, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { viralPosts } from "@/lib/mock";
import { toast } from "sonner";

export default function ViralSavedPage() {
  const [savedPosts, setSavedPosts] = useState(viralPosts.slice(0, 3));

  const handleRemoveSaved = (id: string, author: string) => {
    setSavedPosts((prev) => prev.filter((p) => p.id !== id));
    toast.success(`Removed ${author}'s post from saved library`);
  };

  if (savedPosts.length === 0) {
    return (
      <EmptyState 
        icon={Bookmark} 
        title="No saved posts yet" 
        description="Bookmark posts from the viral feed to build your inspiration library." 
      />
    );
  }

  return (
    <div className="space-y-3">
      {savedPosts.map((p) => (
        <Card key={p.id} className="border-border/60">
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="flex items-start gap-3">
              <Avatar>
                <AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{p.avatar}</AvatarFallback>
              </Avatar>
              <div>
                <div className="text-sm font-semibold">{p.author}</div>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{p.hook}</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => handleRemoveSaved(p.id, p.author)}
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
              aria-label="Remove saved post"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
