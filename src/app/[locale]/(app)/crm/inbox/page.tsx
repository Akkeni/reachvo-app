"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Mail, Search, Smile, Paperclip, Sparkles, Send, MessageSquare,
  RotateCw, Pencil, X,
} from "lucide-react";
import { Linkedin } from "@/components/icons/linkedin";
import { conversations, thread } from "@/lib/crm-mock";
import { cn } from "@/lib/utils";

const AI_SUGGESTION =
  "Hi Sarah — happy to share the deck! I'll send it over in the next message along with a 2-minute Loom that walks through how we recover sender reputation with our warmup. Quick question first: roughly how many inboxes are you sending from today? That'll help me tailor what I show you.";

const TONES = ["Professional", "Friendly", "Direct", "Empathetic"] as const;

export default function InboxPage() {
  const [selectedId, setSelectedId] = useState<string | null>(conversations[0]?.id ?? null);
  const [filter, setFilter] = useState<"all" | "linkedin" | "email" | "unread">("all");
  const [reply, setReply] = useState("");
  const [aiState, setAiState] = useState<"closed" | "loading" | "open">("closed");
  const [tone, setTone] = useState<(typeof TONES)[number]>("Professional");
  const replyRef = useRef<HTMLTextAreaElement>(null);

  const filtered = conversations.filter((c) =>
    filter === "all" ? true : filter === "unread" ? c.unread : c.channel === filter,
  );
  const selected = conversations.find((c) => c.id === selectedId);
  const unreadCount = conversations.filter((c) => c.unread).length;

  const triggerAi = () => {
    if (aiState !== "closed") return;
    setAiState("loading");
    setTimeout(() => setAiState("open"), 1500);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        triggerAi();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const useDraft = () => {
    setReply(AI_SUGGESTION);
    setAiState("closed");
    replyRef.current?.focus();
  };

  return (
    <div className="flex h-[calc(100vh-9rem)] overflow-hidden rounded-xl border border-border/60 bg-card">
      <aside className="flex w-80 shrink-0 flex-col border-r border-border/60">
        <div className="space-y-3 border-b border-border/60 p-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search conversations" />
          </div>
          <div className="flex gap-1 text-xs">
            {([
              ["all", "All"],
              ["linkedin", "LinkedIn"],
              ["email", "Email"],
              ["unread", `Unread (${unreadCount})`],
            ] as const).map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k as typeof filter)} className={cn("rounded-md px-2 py-1", filter === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>{l}</button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {filtered.map((c) => (
            <button key={c.id} onClick={() => setSelectedId(c.id)} className={cn("flex w-full items-start gap-3 border-b border-border/60 p-3 text-left hover:bg-muted/40", selectedId === c.id && "bg-muted/60")}>
              <Avatar className="h-9 w-9"><AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">{c.initials}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {c.channel === "linkedin" ? <Linkedin className="h-3 w-3 text-blue-500" /> : <Mail className="h-3 w-3 text-red-500" />}
                  <span className="truncate text-sm font-medium">{c.name}</span>
                  <span className="ml-auto text-[11px] text-muted-foreground">{c.time}</span>
                </div>
                <div className="truncate text-xs text-muted-foreground">{c.snippet}</div>
              </div>
              {c.unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" />}
            </button>
          ))}
        </div>
      </aside>

      <section className="relative flex flex-1 flex-col overflow-hidden">
        {selected ? (
          <>
            <div className="flex items-center justify-between border-b border-border/60 p-3">
              <div>
                <div className="font-medium">{selected.name}</div>
                <div className="text-xs text-muted-foreground">{selected.company}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="gap-1">
                  {selected.channel === "linkedin" ? <Linkedin className="h-3 w-3" /> : <Mail className="h-3 w-3" />}
                  {selected.channel}
                </Badge>
                <Button variant="ghost" size="sm">View Profile</Button>
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {thread.map((m) => (
                <div key={m.id} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[70%] rounded-2xl px-4 py-2 text-sm",
                    m.from === "me" ? "bg-gradient-primary text-primary-foreground" : "bg-muted text-foreground")}>
                    <div>{m.text}</div>
                    <div className={cn("mt-1 text-[10px]", m.from === "me" ? "text-primary-foreground/70" : "text-muted-foreground")}>{m.time}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className={cn("space-y-2 border-t border-border/60 p-3 transition-opacity", aiState === "open" && "opacity-60")}>
              {aiState === "loading" ? (
                <div className="flex items-center gap-3 rounded-md border border-primary/30 bg-primary/5 px-3 py-6 text-sm">
                  <Sparkles className="h-5 w-5 animate-pulse text-primary" />
                  <div>
                    <div className="font-medium">AI Drafting…</div>
                    <div className="text-xs text-muted-foreground">Generating reply based on conversation context…</div>
                  </div>
                </div>
              ) : (
                <Textarea
                  ref={replyRef}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply..."
                  className="resize-none"
                  rows={3}
                />
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Button variant="ghost" size="icon"><Smile className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon"><Paperclip className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={triggerAi}>
                    <Sparkles className="mr-1 h-4 w-4 text-primary" /> AI Draft
                  </Button>
                </div>
                <Button className="bg-gradient-primary text-primary-foreground"><Send className="mr-1 h-4 w-4" /> Send</Button>
              </div>
              <div className="text-right text-[11px] text-muted-foreground">
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">Ctrl</kbd> +{" "}
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">K</kbd> for AI Draft
              </div>
            </div>

            {aiState === "open" && (
              <div className="absolute inset-x-0 bottom-0 z-10 animate-in slide-in-from-bottom duration-300">
                <div className="border-t-2 border-primary/40 bg-background/95 p-4 shadow-2xl backdrop-blur">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold">AI Reply Suggestion</span>
                      <Badge variant="outline" className="text-[10px]">Gemini Pro</Badge>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAiState("closed")}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <Textarea
                    value={AI_SUGGESTION}
                    readOnly
                    rows={4}
                    className="resize-none border-primary/30 bg-primary/5 text-sm"
                  />
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {TONES.map((t) => (
                      <button
                        key={t}
                        onClick={() => setTone(t)}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs transition",
                          tone === t ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => { setAiState("loading"); setTimeout(() => setAiState("open"), 1200); }}>
                      <RotateCw className="mr-1 h-3.5 w-3.5" /> Regenerate
                    </Button>
                    <Button variant="outline" size="sm" onClick={useDraft}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button size="sm" className="ml-auto bg-gradient-primary text-primary-foreground">
                      <Send className="mr-1 h-3.5 w-3.5" /> Send Now
                    </Button>
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    AI suggestions are drafts. Always review before sending.
                  </p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-muted-foreground">
            <MessageSquare className="h-10 w-10" />
            <p className="mt-3 text-sm">Select a conversation to start reading</p>
          </div>
        )}
      </section>
    </div>
  );
}
