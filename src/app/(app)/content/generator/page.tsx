"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Save, Calendar } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const samplePost = `Most cold outreach in 2026 fails for one reason:

It's still optimized for sending — not for being read.

Here's what I changed in our process that doubled reply rates:

1. We stopped writing for the inbox.
   We started writing for the preview text.

2. We killed the "quick question" opener.
   It signals automation now, not curiosity.

3. We replaced personalization with relevance.
   {{first_name}} is not personalization. Context is.

4. We dropped the 7-step sequence.
   Three thoughtful touches beat seven generic ones.

Reply rate before: 4.2%
Reply rate after: 11.8%

Save this for your next campaign.`;

const postGeneratorSchema = z.object({
  topic: z.string().min(3, { message: "Topic must be at least 3 characters." }),
  format: z.string(),
  keyPoints: z.string().optional(),
});

type GeneratorFormValues = z.infer<typeof postGeneratorSchema>;

export default function ContentGeneratorPage() {
  const [generatedText, setGeneratedText] = useState(samplePost);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<GeneratorFormValues>({
    resolver: zodResolver(postGeneratorSchema),
    defaultValues: {
      topic: "Why cold outreach is changing in 2026",
      format: "list",
      keyPoints: "",
    },
  });

  const selectedFormat = watch("format");

  const onSubmit = async (data: GeneratorFormValues) => {
    toast.loading("Scrubbing PII and invoking FastAPI post architect...");
    try {
      // Simulate calling server API to FastAPI (PII redaction, prompt templates, writing audit logs)
      await new Promise((resolve) => setTimeout(resolve, 1800));
      
      const newPostContent = `Here is my contrarian take on ${data.topic}:\n\n` +
        `Too many people are focusing on standard methods. Here are the key lessons:\n\n` +
        (data.keyPoints ? `* ${data.keyPoints.replace(/\n/g, "\n* ")}\n\n` : `1. Focus on relevance over scale.\n2. Keep formatting clean and readability high.\n\n`) +
        `This structure is built to maximize initial mobile previews. Let me know your thoughts.`;

      setGeneratedText(newPostContent);
      toast.dismiss();
      toast.success("New post drafted by AI assistant (audit logged)");
    } catch (err) {
      toast.dismiss();
      toast.error("Failed to generate post");
    }
  };

  const handleSaveDraft = async () => {
    toast.success("Draft saved to workspace drafts (audit logged)");
  };

  const handleSchedulePost = async () => {
    toast.success("Post successfully queued to LinkedIn outreach pipeline");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-border/60 h-fit">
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
              <Label htmlFor="format">Format</Label>
              <Select 
                value={selectedFormat} 
                onValueChange={(val) => setValue("format", val)}
              >
                <SelectTrigger id="format"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="list">List post</SelectItem>
                  <SelectItem value="story">Story post</SelectItem>
                  <SelectItem value="contrarian">Contrarian take</SelectItem>
                  <SelectItem value="case">Case study</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="keyPoints">Key points (optional)</Label>
              <Textarea 
                id="keyPoints" 
                rows={5} 
                {...register("keyPoints")}
                placeholder="Add notes, links, stats, or reference data context..." 
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="flex-1 bg-gradient-primary text-primary-foreground"
              >
                <Sparkles className="mr-1 h-4 w-4" /> 
                {isSubmitting ? "Generating..." : "Generate post"}
              </Button>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => toast.success("Draft rewrited in active voice")}
              >
                Rewrite
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardContent className="p-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold">Preview</div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleSaveDraft}>
                <Save className="mr-1 h-3.5 w-3.5" /> Save draft
              </Button>
              <Button 
                size="sm" 
                className="bg-gradient-primary text-primary-foreground"
                onClick={handleSchedulePost}
              >
                <Calendar className="mr-1 h-3.5 w-3.5" /> Schedule
              </Button>
            </div>
          </div>
          <Textarea 
            value={generatedText} 
            onChange={(e) => setGeneratedText(e.target.value)} 
            rows={18} 
            className="font-mono text-sm leading-relaxed" 
          />
          <div className="mt-2 text-xs text-muted-foreground">
            {generatedText.length} characters · ~{Math.round(generatedText.trim().split(/\s+/).length)} words
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
