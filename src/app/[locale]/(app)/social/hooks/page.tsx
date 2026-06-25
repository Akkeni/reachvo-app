"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Sparkles, PlusCircle, Copy, Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { hooks } from "@/lib/mock";
import { toast } from "sonner";

export default function HookGeneratorPage() {
  const [generatedHooks, setGeneratedHooks] = useState(hooks);

  const handleGenerate = () => {
    toast.success("Generated 8 new hooks");
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      {/* Left Panel: Generator Controls */}
      <Card className="border-border/60 h-fit">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <div className="grid h-7 w-7 place-items-center rounded-md bg-gradient-primary text-primary-foreground">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div className="text-sm font-semibold">Generator Options</div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Topic</Label>
            <Input defaultValue="Cold outreach in 2026" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Tone</Label>
            <Select defaultValue="contrarian">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="contrarian">Contrarian</SelectItem>
                <SelectItem value="story">Story</SelectItem>
                <SelectItem value="data">Data-driven</SelectItem>
                <SelectItem value="curiosity">Curiosity</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Audience</Label>
            <Select defaultValue="founders">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="founders">Founders</SelectItem>
                <SelectItem value="marketers">Marketers</SelectItem>
                <SelectItem value="sales">Sales</SelectItem>
                <SelectItem value="creators">Creators</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            className="w-full bg-gradient-primary text-primary-foreground"
            onClick={handleGenerate}
          >
            <Sparkles className="mr-2 h-4 w-4" /> Generate hooks
          </Button>
        </CardContent>
      </Card>

      {/* Right Panel: Results Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Generated Hooks
          </h2>
          <Badge variant="outline">{generatedHooks.length} Ideas</Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {generatedHooks.map((h) => (
            <Card key={h.id} className="border-border/60 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <CardContent className="p-5 flex flex-col h-full justify-between gap-4">
                <div className="space-y-2">
                  <Badge variant="outline" className="text-[10px] w-fit">
                    {h.category}
                  </Badge>
                  <p className="text-sm leading-relaxed text-foreground font-medium">
                    "{h.text}"
                  </p>
                </div>
                <div className="flex gap-2 pt-2 border-t border-border/60">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 flex-1 text-xs"
                    onClick={() => {
                      // Save to clipboard and direct to compose
                      navigator.clipboard?.writeText(h.text);
                      toast.success("Hook copied! Go to Compose tab to start writing.");
                    }}
                  >
                    <PlusCircle className="mr-1.5 h-3.5 w-3.5 text-primary" /> Use Hook
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    aria-label="Copy"
                    onClick={() => handleCopy(h.text)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    aria-label="Save"
                  >
                    <Bookmark className={cn("h-4 w-4", h.saved && "fill-primary text-primary")} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
