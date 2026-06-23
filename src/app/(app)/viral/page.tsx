"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { viralPosts as initialViralPosts } from "@/lib/mock";
import { Bookmark, Heart, MessageSquare, Share2, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ViralFeedPage() {
  const [q, setQ] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [savedPostIds, setSavedPostIds] = useState<string[]>(["v1", "v3", "v6"]); // Seeded saved items
  
  const handleToggleSave = (id: string, author: string) => {
    setSavedPostIds((prev) => {
      const isAlreadySaved = prev.includes(id);
      if (isAlreadySaved) {
        toast.success(`Removed ${author}'s post from saved library`);
        return prev.filter((pId) => pId !== id);
      } else {
        toast.success(`Saved ${author}'s post to library (workspace-scoped)`);
        return [...prev, id];
      }
    });
  };

  const filtered = initialViralPosts
    .filter((p) => {
      if (activeCategory === "All") return true;
      if (activeCategory === "Founders" && p.industry === "Founder") return true;
      if (activeCategory === "Creators" && p.industry === "Creator") return true;
      if (activeCategory === "Marketing" && p.industry === "Marketing") return true;
      if (activeCategory === "Sales" && p.industry === "B2B SaaS") return true; // Mapping Sales to SaaS mockup
      return true;
    })
    .filter((p) =>
      [p.author, p.hook, p.industry, p.topic].some((s) => s.toLowerCase().includes(q.toLowerCase()))
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            value={q} 
            onChange={(e) => setQ(e.target.value)} 
            placeholder="Search hooks, authors, industries…" 
            className="pl-8" 
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {["All", "Founders", "Creators", "Marketing", "Sales"].map((c) => (
            <Button 
              key={c} 
              variant={activeCategory === c ? "default" : "outline"} 
              size="sm" 
              onClick={() => setActiveCategory(c)}
              className={activeCategory === c ? "bg-gradient-primary text-primary-foreground border-0" : ""}
            >
              {c}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((p) => {
          const isSaved = savedPostIds.includes(p.id);
          return (
            <Card key={p.id} className="border-border/60 transition hover:shadow-elegant flex flex-col justify-between">
              <CardContent className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <Avatar>
                        <AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{p.avatar}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-semibold leading-tight">{p.author}</div>
                        <div className="text-xs text-muted-foreground">{p.role} · {p.postedAt}</div>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      aria-label="Save post"
                      onClick={() => handleToggleSave(p.id, p.author)}
                      className={cn("h-8 w-8 hover:bg-muted", isSaved ? "text-primary" : "text-muted-foreground")}
                    >
                      <Bookmark className={cn("h-4 w-4", isSaved ? "fill-primary" : "")} />
                    </Button>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-foreground">{p.hook}</p>
                </div>
                <div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge variant="outline">{p.topic}</Badge>
                    <Badge variant="outline">{p.industry}</Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {p.likes.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {p.comments.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Share2 className="h-3 w-3" />
                        {p.shares.toLocaleString()}
                      </span>
                    </div>
                    <span className="font-medium text-foreground">{(p.impressions / 1000).toFixed(0)}k impressions</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
