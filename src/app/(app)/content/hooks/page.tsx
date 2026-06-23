"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { hooks as initialHooks } from "@/lib/mock";
import { Bookmark, Copy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const hooksFormSchema = z.object({
  topic: z.string().min(3, { message: "Topic must be at least 3 characters." }).max(120, { message: "Topic is too long." }),
  tone: z.string(),
  audience: z.string(),
});

type HooksFormValues = z.infer<typeof hooksFormSchema>;

export default function ContentHooksPage() {
  const [hooks, setHooks] = useState(initialHooks);
  const [savedHookIds, setSavedHookIds] = useState<string[]>(["h1", "h3", "h6"]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<HooksFormValues>({
    resolver: zodResolver(hooksFormSchema),
    defaultValues: {
      topic: "Cold outreach in 2026",
      tone: "contrarian",
      audience: "founders",
    },
  });

  const selectedTone = watch("tone");
  const selectedAudience = watch("audience");

  const onSubmit = async (data: HooksFormValues) => {
    toast.loading("Encrypting context and calling FastAPI gateway...");
    try {
      // Simulate calling server route proxy to FastAPI (re-templating + PII scrub, writing audit logs)
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      const generated = [
        {
          id: `h_${Date.now()}_1`,
          text: `Most ${data.audience} ignore cold outreach. Here's the contrarian 3-step sequence I use to stand out in 2026:`,
          category: data.tone.toUpperCase(),
          saved: false,
        },
        {
          id: `h_${Date.now()}_2`,
          text: `I spent 14 hours auditing ${data.topic}. The biggest mistake I see:`,
          category: "DATA",
          saved: false,
        },
        {
          id: `h_${Date.now()}_3`,
          text: `Stop sending generic template pitches. Try this preview-text optimization instead:`,
          category: data.tone.toUpperCase(),
          saved: false,
        },
      ];

      setHooks((prev) => [...generated, ...prev]);
      toast.dismiss();
      toast.success(`Generated 3 hooks using ${data.tone} tone (audit logged)`);
    } catch (err) {
      toast.dismiss();
      toast.error("Failed to generate hooks");
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Hook copied to clipboard");
  };

  const handleToggleSaveHook = (id: string) => {
    setSavedHookIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        toast.success("Hook removed from saved library");
        return prev.filter((hId) => hId !== id);
      } else {
        toast.success("Hook saved to library (workspace-scoped)");
        return [...prev, id];
      }
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="border-border/60 lg:col-span-1 h-fit">
        <CardContent className="space-y-4 p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="topic">Topic</Label>
              <Input id="topic" {...register("topic")} />
              {errors.topic && (
                <p className="text-xs text-destructive">{errors.topic.message}</p>
              )}
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="tone">Tone</Label>
              <Select 
                value={selectedTone} 
                onValueChange={(val) => setValue("tone", val)}
              >
                <SelectTrigger id="tone"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="contrarian">Contrarian</SelectItem>
                  <SelectItem value="story">Story</SelectItem>
                  <SelectItem value="data">Data-driven</SelectItem>
                  <SelectItem value="curiosity">Curiosity</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="audience">Audience</Label>
              <Select 
                value={selectedAudience} 
                onValueChange={(val) => setValue("audience", val)}
              >
                <SelectTrigger id="audience"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="founders">Founders</SelectItem>
                  <SelectItem value="marketers">Marketers</SelectItem>
                  <SelectItem value="sales">Sales</SelectItem>
                  <SelectItem value="creators">Creators</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="w-full bg-gradient-primary text-primary-foreground"
            >
              <Sparkles className="mr-1 h-4 w-4" /> 
              {isSubmitting ? "Generating..." : "Generate hooks"}
            </Button>
          </form>
        </CardContent>
      </Card>
      
      <div className="space-y-3 lg:col-span-2">
        {hooks.map((h) => {
          const isSaved = savedHookIds.includes(h.id);
          return (
            <Card key={h.id} className="border-border/60">
              <CardContent className="flex items-start justify-between gap-3 p-5">
                <div>
                  <Badge variant="outline" className="mb-2 uppercase tracking-wider text-[10px]">
                    {h.category}
                  </Badge>
                  <p className="text-sm leading-relaxed">{h.text}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    aria-label="Copy hook" 
                    onClick={() => handleCopy(h.text)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    aria-label="Save hook"
                    onClick={() => handleToggleSaveHook(h.id)}
                    className={isSaved ? "text-primary hover:bg-muted" : "text-muted-foreground hover:bg-muted"}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? "fill-primary" : ""}`} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
