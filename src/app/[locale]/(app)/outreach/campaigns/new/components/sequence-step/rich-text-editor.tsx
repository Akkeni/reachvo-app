"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Video,
  Paperclip,
  Sparkles as SparklesIcon,
  Trash2,
  Type,
  Palette,
  Link,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Image,
  Mic,
  FileText,
  FileVideo,
  X,
} from "lucide-react";
import { PersonalizationDropdown, RecordingTriggerMenu } from "./dropdown-menus";

export function formatBytes(bytes: number, decimals = 2) {
  if (!bytes) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function insertHTMLAtCursor(html: string) {
  const sel = window.getSelection();
  if (sel && sel.getRangeAt && sel.rangeCount) {
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const el = document.createElement("div");
    el.innerHTML = html;
    const frag = document.createDocumentFragment();
    let node;
    while ((node = el.firstChild)) {
      frag.appendChild(node);
    }
    range.insertNode(frag);
  }
}

interface CustomRichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  attachments: any[];
  onUpdateAttachments: (files: any[]) => void;
  onStartRecording: (type: "audio" | "video" | "screen") => void;
}

export function CustomRichTextEditor({
  value,
  onChange,
  attachments,
  onUpdateAttachments,
  onStartRecording,
}: CustomRichTextEditorProps) {
  const [viewCode, setViewCode] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [bgColorOpen, setBgColorOpen] = useState(false);
  const [fontFamily, setFontFamily] = useState("Arial");
  const [fontSize, setFontSize] = useState("14px");

  const editorRef = useRef<HTMLDivElement>(null);
  const [savedSelection, setSavedSelection] = useState<Range | null>(null);

  // Sync state back to DOM only if external change occurred
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  // Keep selection up to date robustly
  useEffect(() => {
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
          setSavedSelection(range.cloneRange());
        }
      }
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, []);

  function restoreSelection() {
    if (editorRef.current) {
      editorRef.current.focus();
    }
    if (savedSelection) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelection.cloneRange());
      }
    }
  }

  function format(command: string, arg = "") {
    restoreSelection();
    document.execCommand(command, false, arg);
    const el = editorRef.current;
    if (el) {
      onChange(el.innerHTML);
    }
  }

  function applyColor(type: "foreColor" | "backColor", color: string) {
    restoreSelection();
    if (type === "foreColor") {
      format("foreColor", color);
    } else {
      try {
        document.execCommand("hiliteColor", false, color);
      } catch (e) {
        document.execCommand("backColor", false, color);
      }
      const el = editorRef.current;
      if (el) {
        onChange(el.innerHTML);
      }
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;

    const MAX_FILE_BYTES = 10 * 1024 * 1024;   // 10 MB per file
    const MAX_TOTAL_BYTES = 25 * 1024 * 1024;  // 25 MB total (Gmail/ESP safe limit)

    const currentTotal = attachments.reduce((sum: number, a: any) => sum + (a.size || 0), 0);

    Array.from(files).forEach((file) => {
      // Per-file limit
      if (file.size > MAX_FILE_BYTES) {
        toast.error(
          `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB — exceeds the 10 MB per-file limit. Please compress or choose a smaller file.`
        );
        return;
      }

      // Running total limit
      const projectedTotal = currentTotal + file.size;
      if (projectedTotal > MAX_TOTAL_BYTES) {
        const remainingMB = ((MAX_TOTAL_BYTES - currentTotal) / 1024 / 1024).toFixed(1);
        toast.error(
          `Adding "${file.name}" would exceed the 25 MB total attachment limit. You have ${remainingMB} MB remaining.`
        );
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;
        onUpdateAttachments([
          ...attachments,
          {
            name: file.name,
            data: base64data,
            size: file.size,
            type: file.type,
          },
        ]);
        toast.success(`Attached "${file.name}" (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
      };
      reader.readAsDataURL(file);
    });
    // Reset input so the same file can be re-selected after removal
    e.target.value = "";
  }

  function handleRemoveAttachment(index: number) {
    const updated = [...attachments];
    updated.splice(index, 1);
    onUpdateAttachments(updated);
    toast.info("Attachment removed");
  }

  function handleInsertLink() {
    const url = prompt("Enter URL:", "https://");
    if (url) {
      format("createLink", url);
    }
  }

  function handleInsertImage() {
    const MAX_INLINE_IMAGE_BYTES = 1 * 1024 * 1024; // 1 MB — keeps email body small
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > MAX_INLINE_IMAGE_BYTES) {
        toast.error(
          `Image is ${(file.size / 1024 / 1024).toFixed(1)} MB — inline images in email body must be under 1 MB to avoid being blocked by email clients. Use "Attach File" instead for larger images.`
        );
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        format("insertImage", reader.result as string);
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  function handleInsertVideo() {
    // Videos cannot be embedded in email bodies (stripped by Gmail/Outlook).
    // Open a file picker and attach the video as a file attachment instead.
    const MAX_FILE_BYTES = 10 * 1024 * 1024;   // 10 MB per file
    const MAX_TOTAL_BYTES = 25 * 1024 * 1024;  // 25 MB total

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "video/*";
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (file.size > MAX_FILE_BYTES) {
        toast.error(
          `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB — exceeds the 10 MB per-file limit. Please compress or choose a smaller file.`
        );
        return;
      }

      const currentTotal = attachments.reduce((sum: number, a: any) => sum + (a.size || 0), 0);
      if (currentTotal + file.size > MAX_TOTAL_BYTES) {
        const remainingMB = ((MAX_TOTAL_BYTES - currentTotal) / 1024 / 1024).toFixed(1);
        toast.error(
          `Adding "${file.name}" would exceed the 25 MB total attachment limit. You have ${remainingMB} MB remaining.`
        );
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateAttachments([
          ...attachments,
          { name: file.name, data: reader.result as string, size: file.size, type: file.type },
        ]);
        toast.info(`"${file.name}" attached — videos are sent as attachments in emails.`);
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  function handleGenerateAIDraft() {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setTimeout(() => {
      const generated = `<div>Hi {{firstName}},</div><div><br></div><div>I was reading your profile and saw your interest in SaaS scalability. I wanted to see if you have considered automating parts of your outreach loop? Reachvo connects directly with your stack and schedules automatically.</div><div><br></div><div>Would you be open to a quick call next week?</div><div><br></div><div>Best,</div><div>{{senderName}}</div>`;
      onChange(generated);
      setAiLoading(false);
      setAiOpen(false);
      setAiPrompt("");
      toast.success("AI Draft generated!");
    }, 1500);
  }

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm flex flex-col min-h-[300px]">
      <div className="flex flex-wrap items-center gap-1.5 p-2 bg-muted/30 border-b border-border/80 text-muted-foreground select-none">
        <select
          value={fontFamily}
          onChange={(e) => {
            setFontFamily(e.target.value);
            format("fontName", e.target.value);
          }}
          className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-semibold focus:outline-none text-foreground cursor-pointer"
        >
          <option value="Arial">Arial</option>
          <option value="Comic Sans MS">Comic Sans</option>
          <option value="Courier New">Courier</option>
          <option value="Garamond">Garamond</option>
          <option value="Georgia">Georgia</option>
          <option value="Helvetica">Helvetica</option>
          <option value="Impact">Impact</option>
          <option value="Tahoma">Tahoma</option>
          <option value="Times New Roman">Times</option>
          <option value="Trebuchet MS">Trebuchet</option>
          <option value="Verdana">Verdana</option>
        </select>

        <select
          value={fontSize}
          onChange={(e) => {
            setFontSize(e.target.value);
            const sizeMap: Record<string, string> = {
              "12px": "2",
              "14px": "3",
              "16px": "4",
              "18px": "5",
              "20px": "6",
              "24px": "7",
            };
            format("fontSize", sizeMap[e.target.value] || "3");
          }}
          className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-semibold focus:outline-none text-foreground cursor-pointer"
        >
          <option value="12px">12px</option>
          <option value="14px">14px</option>
          <option value="16px">16px</option>
          <option value="18px">18px</option>
          <option value="20px">20px</option>
          <option value="24px">24px</option>
        </select>

        <div className="w-px h-6 bg-border mx-0.5" />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("bold")}
          title="Bold"
        >
          <span className="font-bold text-sm">B</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("italic")}
          title="Italic"
        >
          <span className="italic text-sm font-serif">I</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("underline")}
          title="Underline"
        >
          <span className="underline text-sm font-semibold">U</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("strikeThrough")}
          title="Strikethrough"
        >
          <span className="line-through text-sm">S</span>
        </Button>

        <div className="w-px h-6 bg-border mx-0.5" />

        <div 
          className="relative"
          onMouseEnter={() => setColorOpen(true)}
          onMouseLeave={() => setColorOpen(false)}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer gap-0.5"
            onClick={() => setColorOpen(!colorOpen)}
            title="Text Color"
          >
            <Palette className="h-3.5 w-3.5" />
            <span className="text-[9px] font-bold">A</span>
          </Button>
          {colorOpen && (
            <div className="absolute top-8 left-0 bg-background border border-border rounded-md p-1 shadow-lg z-40 grid grid-cols-7 gap-0.5 w-[140px]">
              {[
                "#000000", "#ff0000", "#ff9900", "#ffff00", "#008000", "#0000ff", "#9900ff",
                "#ffffff", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#c9daf8", "#d9d2e9",
                "#cccccc", "#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a4c2f4", "#b4a7d6",
                "#999999", "#e06666", "#f6b26b", "#ffd966", "#93c47d", "#6d9eeb", "#8e7cc3",
                "#666666", "#cc0000", "#e69138", "#f1c232", "#6aa84f", "#3c78d8", "#674ea7"
              ].map((c) => (
                <button
                  key={c}
                  type="button"
                  className="w-4 h-4 rounded-sm border border-border/40 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }}
                  onClick={() => {
                    applyColor("foreColor", c);
                    setColorOpen(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  title={c}
                />
              ))}
            </div>
          )}
        </div>

        <div 
          className="relative"
          onMouseEnter={() => setBgColorOpen(true)}
          onMouseLeave={() => setBgColorOpen(false)}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer gap-0.5"
            onClick={() => setBgColorOpen(!bgColorOpen)}
            title="Highlight Color"
          >
            <Palette className="h-3.5 w-3.5 text-yellow-500" />
            <span className="text-[9px] font-bold">BG</span>
          </Button>
          {bgColorOpen && (
            <div className="absolute top-8 left-0 bg-background border border-border rounded-md p-1 shadow-lg z-40 grid grid-cols-7 gap-0.5 w-[140px]">
              {[
                "#000000", "#ff0000", "#ff9900", "#ffff00", "#008000", "#0000ff", "#9900ff",
                "#ffffff", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#c9daf8", "#d9d2e9",
                "#cccccc", "#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a4c2f4", "#b4a7d6",
                "#999999", "#e06666", "#f6b26b", "#ffd966", "#93c47d", "#6d9eeb", "#8e7cc3",
                "#666666", "#cc0000", "#e69138", "#f1c232", "#6aa84f", "#3c78d8", "#674ea7"
              ].map((c) => (
                <button
                  key={c}
                  type="button"
                  className="w-4 h-4 rounded-sm border border-border/40 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }}
                  onClick={() => {
                    applyColor("backColor", c);
                    setBgColorOpen(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  title={c}
                />
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-6 bg-border mx-0.5" />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("justifyLeft")}
          title="Align Left"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("justifyCenter")}
          title="Align Center"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("justifyRight")}
          title="Align Right"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("insertUnorderedList")}
          title="Bullet List"
        >
          <List className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={() => format("insertOrderedList")}
          title="Numbered List"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </Button>

        <div className="w-px h-6 bg-border mx-0.5" />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={handleInsertLink}
          title="Insert Link"
        >
          <Link className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
          onClick={handleInsertImage}
          title="Insert Image"
        >
          <Image className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 rounded-lg text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer"
          onClick={handleInsertVideo}
          title="Videos can't be embedded in emails — click to learn more"
        >
          <Video className="h-3.5 w-3.5" />
        </Button>

        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
            onClick={() => setAiOpen(!aiOpen)}
            title="Skoop AI Smart Draft"
          >
            <SparklesIcon className="h-3.5 w-3.5 text-primary animate-pulse" />
          </Button>
          {aiOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setAiOpen(false)} />
              <div className="absolute top-9 right-0 bg-background border border-border rounded-xl p-3 shadow-xl z-40 w-[260px] space-y-3 text-foreground font-sans">
                <div className="text-xs font-bold flex items-center gap-1.5 text-foreground">
                  <SparklesIcon className="h-3.5 w-3.5 text-primary animate-spin" />
                  Skoop AI Smart Draft
                </div>
                <Textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g. Write a connection note asking about their recent marketing goals..."
                  rows={3}
                  className="text-xs text-foreground"
                />
                <div className="flex justify-end gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs rounded-lg text-foreground cursor-pointer"
                    onClick={() => setAiOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 text-xs bg-gradient-primary text-primary-foreground rounded-lg cursor-pointer"
                    onClick={handleGenerateAIDraft}
                    disabled={aiLoading}
                  >
                    {aiLoading ? "Drafting..." : "Generate"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer", viewCode && "bg-primary/10 text-primary")}
          onClick={() => setViewCode(!viewCode)}
          title="HTML Source Editor"
        >
          <Type className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex-1 min-h-[160px] relative p-3">
        {viewCode ? (
          <textarea
            className="w-full h-full min-h-[160px] bg-muted/20 text-xs font-mono p-2 border-0 outline-none focus:ring-0 focus:outline-none resize-y text-foreground"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            className="w-full h-full min-h-[160px] bg-transparent text-sm focus:outline-none prose max-w-none text-foreground outline-none prose-sm dark:prose-invert"
            onInput={(e) => onChange(e.currentTarget.innerHTML)}
          />
        )}
      </div>

      <div className="flex items-center justify-between p-2 bg-muted/20 border-t border-border/80 select-none">
        <div className="flex gap-1.5">
          <PersonalizationDropdown
            direction="up"
            onSelect={(tag) => {
              if (viewCode) {
                onChange(value + tag);
              } else {
                restoreSelection();
                insertHTMLAtCursor(tag);
                const el = editorRef.current;
                if (el) onChange(el.innerHTML);
              }
            }}
          />
          <RecordingTriggerMenu direction="up" onStartRecording={onStartRecording} />
        </div>

        <Label className="cursor-pointer">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-xl text-xs gap-1 border-dashed text-foreground cursor-pointer"
            onClick={() => {
              const fileInput = document.getElementById("rt-file-upload");
              fileInput?.click();
            }}
          >
            <Paperclip className="h-3.5 w-3.5" />
            Attach File
          </Button>
          <input
            id="rt-file-upload"
            type="file"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
        </Label>
      </div>

      {attachments.length > 0 && (
        <div className="bg-muted/10 border-t border-border/80 p-2 space-y-1 max-h-[200px] overflow-y-auto">
          <div className="flex items-center justify-between px-1 mb-1">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">
              Attachments ({attachments.length})
            </p>
            <span className="text-[10px] text-muted-foreground">
              {(attachments.reduce((s: number, a: any) => s + (a.size || 0), 0) / 1024 / 1024).toFixed(2)} MB / 25 MB
            </span>
          </div>
          {attachments.map((file, idx) => {
            const isAudio = file.type?.startsWith("audio");
            const isVideo = file.type?.startsWith("video");
            const isImage = file.type?.startsWith("image");
            const Icon = isAudio ? Mic : isVideo ? FileVideo : isImage ? Image : FileText;
            const iconColor = isAudio
              ? "text-rose-500"
              : isVideo
              ? "text-blue-500"
              : isImage
              ? "text-emerald-500"
              : "text-muted-foreground";
            return (
              <div
                key={`${file.name}-${idx}`}
                className="group flex items-center justify-between gap-2 bg-muted/40 hover:bg-muted/70 px-2.5 py-1.5 rounded-lg text-xs transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={cn("h-3.5 w-3.5 shrink-0", iconColor)} />
                  <span className="truncate font-medium text-foreground" title={file.name}>{file.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0 whitespace-nowrap">
                    ({formatBytes(file.size)})
                  </span>
                </div>
                <button
                  type="button"
                  className="shrink-0 flex items-center justify-center h-5 w-5 rounded-md text-muted-foreground hover:text-white hover:bg-destructive transition-colors cursor-pointer"
                  onClick={() => handleRemoveAttachment(idx)}
                  title={`Remove ${file.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
