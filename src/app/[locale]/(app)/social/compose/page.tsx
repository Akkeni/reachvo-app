"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Bold, Italic, Smile, Hash, Sparkles, ThumbsUp, MessageCircle, Repeat2, Send,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function ComposePage() {
  const [text, setText] = useState("");
  const [schedule, setSchedule] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

  // Modal Generator Fields
  const [topic, setTopic] = useState("Why cold outreach is changing in 2026");
  const [format, setFormat] = useState("list");
  const [keyPoints, setKeyPoints] = useState("");

  const count = text.length;
  const color = count > 2900 ? "text-red-500" : count > 2700 ? "text-amber-500" : "text-muted-foreground";

  const handleGenerateAndInsert = () => {
    const generatedPost = `Most cold outreach in 2026 fails for one reason: it's still optimized for sending — not for being read.\n\nHere's what changed in our process that doubled reply rates across 40+ campaigns:\n\n1. We stopped writing for the inbox and started writing for the preview text. The first 60 characters do 80% of the work — that's where opens are won or lost.\n\n2. We killed the "quick question" opener. It used to feel polite. In 2026, it signals automation. Replace it with a single sentence of context that only this person would recognize.\n\n3. We replaced personalization with relevance. {{first_name}} is not personalization. Citing the project they shipped last week is.\n\n4. We dropped the 7-step sequence. Three thoughtful touches beat seven generic ones every time. Length kills response rate after step 4.\n\n5. We rewrote our CTA. "Do you have 15 minutes?" became "If this resonates, just reply with a 1." Lower friction. Higher signal.\n\nTopic: ${topic}\nFormat: ${format}\nKey points: ${keyPoints || "Standard 2026 conversion optimizations"}\n\nReply rate before: 4.2%\nReply rate after: 11.8%\n\nThe lesson: cold outreach isn't dead. Lazy outreach is.\n\nSave this for your next campaign — and tell me which one you'll test first.`;

    setText(generatedPost);
    setIsGenerateModalOpen(false);
    toast.success("Post generated and inserted successfully!");
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* LEFT COLUMN — Composer */}
        <div className="space-y-4">
          <Card className="border-border/60">
            <CardContent className="space-y-3 p-5">
              <Select defaultValue="alex">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alex">Alex Rivera · LinkedIn</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1 border-b border-border/60 pb-2">
                <Button variant="ghost" size="icon"><Bold className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon"><Italic className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon"><Smile className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon"><Hash className="h-4 w-4" /></Button>
                <div className="ml-auto" />
                {text.trim() ? (
                  <Button variant="ghost" size="sm" onClick={() => toast.success("Rewriting with AI…")}>
                    <Wand2 className="mr-1 h-4 w-4 text-primary" /> Rewrite
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setIsGenerateModalOpen(true)}>
                    <Sparkles className="mr-1 h-4 w-4 text-primary" /> Generate
                  </Button>
                )}
              </div>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="What do you want to share? (Click Generate to use AI)"
                className="min-h-[420px] resize-y"
              />
              <div className="flex items-center justify-between">
                <span className={cn("text-xs", color)}>{count.toLocaleString()} / 3,000</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (text.trim()) {
                      toast.success("Expanding text with AI...");
                      setText((t) => t + "\n\n💡 Pro tip: Always optimize for relevance over generic personalization to stand out in the feed.");
                    } else {
                      setIsGenerateModalOpen(true);
                    }
                  }}
                >
                  <Sparkles className="mr-1 h-4 w-4 text-primary" /> Expand with AI →
                </Button>
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <div className="flex items-center gap-2 text-sm">
                  <Switch checked={schedule} onCheckedChange={setSchedule} id="sched" />
                  <label htmlFor="sched" className="cursor-pointer select-none">Schedule for later</label>
                </div>
              </div>
              {schedule && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input type="date" />
                  <Input type="time" />
                </div>
              )}
            </CardContent>
          </Card>
          <div className="flex justify-end gap-2">
            <Button variant="outline">Save Draft</Button>
            <Button className="bg-gradient-primary text-primary-foreground" disabled={!text.length}>
              <Send className="mr-1 h-4 w-4" /> {schedule ? "Schedule" : "Post Now"}
            </Button>
          </div>
        </div>

        {/* RIGHT COLUMN — Preview */}
        <div>
          <div className="sticky top-6 space-y-2">
            <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              Live LinkedIn Preview
            </div>
            <Card className="border-border/60">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start gap-2">
                  <Avatar>
                    <AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">
                      AR
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">
                      Alex Rivera <span className="text-xs font-normal text-muted-foreground">· 1st</span>
                    </div>
                    <div className="text-xs text-muted-foreground">Founder @ Reachvo · Just now</div>
                  </div>
                  <Button variant="ghost" size="sm" className="text-blue-500">+ Follow</Button>
                </div>
                <div className="whitespace-pre-wrap text-sm leading-relaxed min-h-[120px]">
                  {text || <span className="text-muted-foreground italic">Your post will preview here live as you write...</span>}
                </div>
                <div className="flex items-center justify-around border-t border-border/60 pt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 cursor-pointer hover:bg-muted/50 p-1.5 rounded"><ThumbsUp className="h-4 w-4" /> Like</span>
                  <span className="flex items-center gap-1 cursor-pointer hover:bg-muted/50 p-1.5 rounded"><MessageCircle className="h-4 w-4" /> Comment</span>
                  <span className="flex items-center gap-1 cursor-pointer hover:bg-muted/50 p-1.5 rounded"><Repeat2 className="h-4 w-4" /> Repost</span>
                  <span className="flex items-center gap-1 cursor-pointer hover:bg-muted/50 p-1.5 rounded"><Send className="h-4 w-4" /> Send</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* AI GENERATOR MODAL */}
      <Dialog open={isGenerateModalOpen} onOpenChange={setIsGenerateModalOpen}>
        <DialogContent className="sm:max-w-[480px] border-border/60">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Generate Post with AI
            </DialogTitle>
            <DialogDescription>
              Provide a topic and formatting style to automatically draft a high-converting LinkedIn post.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Why cold outreach is changing..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="format">Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger id="format">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="list">List post</SelectItem>
                  <SelectItem value="story">Story post</SelectItem>
                  <SelectItem value="contrarian">Contrarian take</SelectItem>
                  <SelectItem value="case">Case study</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="points">Key Points / Context (Optional)</Label>
              <Textarea
                id="points"
                value={keyPoints}
                onChange={(e) => setKeyPoints(e.target.value)}
                placeholder="Include specific stats, lessons, or stories..."
                rows={4}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
            <Button variant="outline" onClick={() => setIsGenerateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-gradient-primary text-primary-foreground"
              onClick={handleGenerateAndInsert}
            >
              <Sparkles className="mr-1.5 h-4 w-4" /> Generate & Insert
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
