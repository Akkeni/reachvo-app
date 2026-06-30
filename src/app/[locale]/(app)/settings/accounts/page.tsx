"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageHeader } from "@/components/app/page-header";
import { DeleteConfirmationModal } from "@/components/app/delete-confirmation-modal";
import { Linkedin } from "@/components/icons/linkedin";
import {
  CalendarDays, Loader2, Mail, Plus, Server, ChevronDown, ChevronUp,
  ShieldCheck, CheckCircle2, AlertCircle, ArrowLeft, Sparkles, Trash2,
  Eye, EyeOff,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES } from "@/lib/utils/countries";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type AccountStatus = "ready" | "warming" | "at_risk" | "paused";
const statusMeta: Record<AccountStatus, { label: string; className: string }> = {
  ready:    { label: "Ready",       className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  warming:  { label: "Warming Up",  className: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  at_risk:  { label: "At Risk",     className: "bg-red-500/15 text-red-600 dark:text-red-400" },
  paused:   { label: "Paused",      className: "bg-muted text-muted-foreground" },
};

function scoreColor(score: number) {
  if (score >= 85) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  return "bg-red-500";
}

function DeliverabilityBar({ score }: { score: number }) {
  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">Deliverability</span>
        <span className="font-medium">{score}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full transition-all duration-200", scoreColor(score))} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function ProviderLogo({ provider }: { provider: string }) {
  const normalized = provider.toLowerCase();
  if (normalized === "linkedin") return <span className="grid h-10 w-10 place-items-center rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400"><Linkedin className="h-5 w-5" /></span>;
  if (normalized === "gmail")    return <span className="grid h-10 w-10 place-items-center rounded-md bg-red-500/15 font-bold text-red-600 dark:text-red-400">G</span>;
  if (normalized === "outlook")  return <span className="grid h-10 w-10 place-items-center rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400"><Mail className="h-5 w-5" /></span>;
  return <span className="grid h-10 w-10 place-items-center rounded-md bg-muted text-muted-foreground"><Server className="h-5 w-5" /></span>;
}

function ProviderMiniLogo({ provider }: { provider: string }) {
  const normalized = provider.toLowerCase();
  if (normalized === "gmail") return <span className="grid h-4 w-4 place-items-center rounded bg-red-500/15 text-[8px] font-bold text-red-600 dark:text-red-400">G</span>;
  if (normalized === "outlook") return <span className="grid h-4 w-4 place-items-center rounded bg-blue-500/15 text-blue-600 dark:text-blue-400"><Mail className="h-2.5 w-2.5" /></span>;
  return <span className="grid h-4 w-4 place-items-center rounded bg-muted text-muted-foreground"><Server className="h-2.5 w-2.5" /></span>;
}

export default function AccountsPage() {
  const [addOpen, setAddOpen] = useState<null | "linkedin" | "email">(null);
  const [linkedinAccounts, setLinkedinAccounts] = useState<any[]>([]);
  const [emailAccounts, setEmailAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; nameOrEmail: string; type: "email" | "linkedin" } | null>(null);

  const [calendars, setCalendars] = useState<{ id: string; name: string; status: "Connected" | "Available" }[]>([
    { id: "google",  name: "Google Calendar",            status: "Available" },
    { id: "outlook", name: "Microsoft Outlook Calendar", status: "Available" },
  ]);
  const [connectingCal, setConnectingCal] = useState<string | null>(null);
  const [limitsOpen, setLimitsOpen] = useState(false);

  const fetchAccounts = async () => {
    try {
      const [emailRes, liRes] = await Promise.all([
        fetch("/api/connections/email"),
        fetch("/api/connections/linkedin")
      ]);

      const emailData = await emailRes.json();
      const liData = await liRes.json();

      if (emailData.success) {
        setEmailAccounts(emailData.data || []);
      }
      if (liData.success) {
        setLinkedinAccounts(liData.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch connected accounts:", err);
      toast.error("Failed to load your connected accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const connectCal = (id: string) => {
    setConnectingCal(id);
    setTimeout(() => {
      setCalendars((prev) => prev.map((c) => (c.id === id ? { ...c, status: "Connected" } : c)));
      setConnectingCal(null);
      toast.success("Calendar connected");
    }, 1200);
  };

  const handleDisconnectEmail = (id: string, email: string) => {
    setDeleteConfirm({ id, nameOrEmail: email, type: "email" });
  };

  const handleDisconnectLinkedIn = (id: string, name: string) => {
    setDeleteConfirm({ id, nameOrEmail: name, type: "linkedin" });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    const { id, type, nameOrEmail } = deleteConfirm;
    setDeletingId(id);
    setDeleteConfirm(null);
    try {
      if (type === "email") {
        const res = await fetch(`/api/connections/email?id=${id}`, { method: "DELETE" });
        const data = await res.json();
        if (data.success) {
          toast.success(`Disconnected ${nameOrEmail}`);
          fetchAccounts();
        } else {
          toast.error(data.error || "Failed to disconnect account.");
        }
      } else {
        const res = await fetch(`/api/connections/linkedin?id=${id}`, { method: "DELETE" });
        const data = await res.json();
        if (data.success) {
          toast.success(`Disconnected profile ${nameOrEmail}`);
          fetchAccounts();
        } else {
          toast.error(data.error || "Failed to disconnect LinkedIn account.");
        }
      }
    } catch {
      toast.error(`An error occurred while disconnecting the ${type} account.`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-10">
      <PageHeader title="Connected Accounts" description="Manage LinkedIn profiles, email inboxes, calendars, and integrations." />

      {/* ---- LinkedIn Accounts ---- */}
      <section className="space-y-4">
        <SectionHeader
          title="LinkedIn Accounts"
          subtitle="Connect LinkedIn profiles to send campaigns, DMs, and track engagement via Unipile."
          action={<Button className="bg-gradient-primary text-primary-foreground" onClick={() => setAddOpen("linkedin")}><Plus className="mr-1 h-4 w-4" /> Add LinkedIn Account</Button>}
        />
        <div className="grid gap-4">
          {loading ? (
            <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : linkedinAccounts.length === 0 ? (
            <Card className="border-border/60 border-dashed"><CardContent className="py-8 text-center text-sm text-muted-foreground">No LinkedIn accounts connected yet.</CardContent></Card>
          ) : (
            linkedinAccounts.map((a) => {
              const initials = (a.fullName || "LI")
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .substring(0, 2)
                .toUpperCase();
              return (
                <AccountCard
                  key={a.id}
                  left={
                    <div className="flex items-center gap-3">
                      <Avatar className="h-11 w-11">
                        {a.profilePictureUrl && <AvatarImage src={a.profilePictureUrl} alt={a.fullName} />}
                        <AvatarFallback className="bg-gradient-primary text-sm text-primary-foreground">{initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold">{a.fullName}<Linkedin className="h-3.5 w-3.5 text-blue-500" /></div>
                        <div className="text-xs text-muted-foreground capitalize">{a.accountType || "standard"} account</div>
                      </div>
                    </div>
                  }
                  stats={[
                    { label: "Invites Limit", value: String(a.maxInvitesPer24h || 20) },
                    { label: "Messages Limit", value: String(a.maxMessagesPer24h || 50) },
                  ]}
                  status={a.isWarmup ? "warming" : "ready"}
                  score={85}
                  onDisconnect={() => handleDisconnectLinkedIn(a.id, a.fullName)}
                  isDeleting={deletingId === a.id}
                />
              );
            })
          )}
        </div>
        <Card className="border-border/60">
          <CardContent className="p-4">
            <button
              onClick={() => setLimitsOpen((v) => !v)}
              className="flex w-full items-center justify-between text-sm transition-all duration-200 hover:text-primary"
            >
              <span className="flex items-center gap-2 font-medium"><ShieldCheck className="h-4 w-4 text-primary" /> Account Limits & Safety</span>
              {limitsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {limitsOpen && (
              <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                <p>LinkedIn enforces daily action limits to protect accounts. New accounts start at 20 invites/day and ramp up to 50/day after a 14-day warmup.</p>
                <p>Warming up your account gradually increases your reputation with LinkedIn's anti-spam systems. We automatically respect human-like sending windows and randomized delays.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* ---- Email Accounts ---- */}
      <section className="space-y-4">
        <SectionHeader
          title="Email Accounts"
          subtitle="Connect your email inboxes for outreach and warmup. Supports Gmail, Outlook, or any provider via IMAP/SMTP."
          action={<Button className="bg-gradient-primary text-primary-foreground" onClick={() => setAddOpen("email")}><Plus className="mr-1 h-4 w-4" /> Add Email Account</Button>}
        />
        <div className="grid gap-4">
          {loading ? (
            <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : emailAccounts.length === 0 ? (
            <Card className="border-border/60 border-dashed"><CardContent className="py-8 text-center text-sm text-muted-foreground">No email accounts connected yet.</CardContent></Card>
          ) : (
            emailAccounts.map((a) => (
              <AccountCard
                key={a.id}
                left={
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Avatar className="h-11 w-11">
                        {a.profilePic && <AvatarImage src={a.profilePic} alt={a.email} />}
                        <AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">
                          {a.email.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 rounded-full bg-background p-0.5 ring-2 ring-background">
                        <ProviderMiniLogo provider={a.provider} />
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{a.email}</div>
                      <div className="text-xs text-muted-foreground">{a.displayName || "Sender"} · <span className="capitalize">{a.provider}</span></div>
                    </div>
                  </div>
                }
                stats={[
                  { label: "Daily Limit", value: String(a.dailyLimit || 200) },
                  { label: "Warmup Mode", value: a.isWarmup ? "Active" : "Disabled" },
                ]}
                status={a.isWarmup ? "warming" : "ready"}
                score={a.healthScore !== undefined ? a.healthScore : 95}
                onDisconnect={() => handleDisconnectEmail(a.id, a.email)}
                isDeleting={deletingId === a.id}
              />
            ))
          )}
        </div>
      </section>

      {/* ---- Calendar Connections ---- */}
      <section className="space-y-4">
        <SectionHeader
          title="Calendar Connections"
          subtitle="Sync your calendar to see meetings alongside your content and outreach schedule."
        />
        <div className="grid gap-4">
          {calendars.map((c) => (
            <AccountCard
              key={c.id}
              left={
                <div className="flex items-center gap-3">
                  <div className={cn("grid h-10 w-10 place-items-center rounded-md", c.id === "google" ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-blue-500/15 text-blue-600 dark:text-blue-400")}>
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{c.name}</div>
                    <div className="text-xs text-muted-foreground">Two-way sync via {c.id === "google" ? "Google" : "Microsoft"} OAuth</div>
                  </div>
                </div>
              }
              stats={[]}
              status={c.status === "Connected" ? "ready" : "paused"}
              score={c.status === "Connected" ? 100 : 0}
              rightAction={
                c.status === "Connected" ? (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">Connected</Badge>
                ) : (
                  <Button size="sm" className="bg-gradient-primary text-primary-foreground" onClick={() => connectCal(c.id)}>Connect</Button>
                )
              }
              hideStatus={c.status !== "Connected"}
            />
          ))}
        </div>
      </section>

      <Dialog open={!!connectingCal} onOpenChange={(o) => !o && setConnectingCal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connecting to {calendars.find((c) => c.id === connectingCal)?.name}…</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center gap-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" /> Completing OAuth handshake…
          </div>
        </DialogContent>
      </Dialog>

      <AddAccountModal kind={addOpen} onClose={() => setAddOpen(null)} onConnected={fetchAccounts} linkedinAccounts={linkedinAccounts} />

      <DeleteConfirmationModal
        open={!!deleteConfirm}
        onOpenChange={(open) => !open && setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        title="Disconnect Connected Account?"
        description={`Are you sure you want to disconnect ${deleteConfirm?.nameOrEmail}? This will stop any active processes or sequences associated with this account.`}
        loading={!!deletingId}
      />
    </div>
  );
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function AccountCard({
  left, stats, status, score, rightAction, hideStatus, onDisconnect, isDeleting = false
}: {
  left: React.ReactNode;
  stats: { label: string; value: string }[];
  status: AccountStatus;
  score: number;
  rightAction?: React.ReactNode;
  hideStatus?: boolean;
  onDisconnect?: () => void;
  isDeleting?: boolean;
}) {
  return (
    <Card className="relative border-border/60 transition-all duration-200 hover:border-primary/40">
      {onDisconnect && (
        <div className="absolute top-3 right-3.5 z-10">
          {isDeleting ? (
            <div className="p-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={onDisconnect}
              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              title="Delete Account"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
      <CardContent className="grid gap-4 p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:items-center">
        {left}
        <div className={cn("grid gap-3", stats.length > 0 ? "grid-cols-3" : "")}>
          {stats.map((s) => (
            <div key={s.label} className="rounded-md border border-border/60 px-3 py-2 text-center">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{s.label}</div>
              <div className="mt-0.5 text-sm font-semibold">{s.value}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-col items-end gap-2 pr-12">
          {rightAction ? rightAction : (
            <>
              {!hideStatus && <Badge className={statusMeta[status].className}>{statusMeta[status].label}</Badge>}
              <DeliverabilityBar score={score} />
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ---- Add Account Modal ----
type ChannelChoice = "linkedin" | "linkedin_cookie" | "gmail" | "outlook" | "imap";

interface AddAccountModalProps {
  kind: null | "linkedin" | "email";
  onClose: () => void;
  onConnected: () => void;
  linkedinAccounts?: any[];
}

function AddAccountModal({ kind, onClose, onConnected, linkedinAccounts = [] }: AddAccountModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [choice, setChoice] = useState<ChannelChoice | null>(null);
  const [testing, setTesting] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [scopesOpen, setScopesOpen] = useState(false);

  // SMTP/IMAP inputs
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpSsl, setSmtpSsl] = useState(false);
  const [smtpLogin, setSmtpLogin] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [imapHost, setImapHost] = useState("");
  const [imapPort, setImapPort] = useState("993");
  const [imapSsl, setImapSsl] = useState(true);
  const [imapLogin, setImapLogin] = useState("");
  const [imapPassword, setImapPassword] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [senderName, setSenderName] = useState("");

  // Unipile inputs & checkpoint states
  const [linkedinUsername, setLinkedinUsername] = useState("");
  const [linkedinPassword, setLinkedinPassword] = useState("");
  const [proxyCountry, setProxyCountry] = useState("US");
  const [activeCheckpoint, setActiveCheckpoint] = useState<{ id: string; type: string; payload: any } | null>(null);
  const [checkpointCode, setCheckpointCode] = useState("");
  const [authIntentId, setAuthIntentId] = useState("");
  const [extFlowState, setExtFlowState] = useState<"idle" | "checking" | "not_installed" | "prompt_login" | "connecting" | "error">("idle");
  const [extError, setExtError] = useState("");
  const [accountType, setAccountType] = useState<"classic" | "sales_navigator" | "recruiter">("classic");
  const [showPassword, setShowPassword] = useState(false);
  const [userAgent, setUserAgent] = useState("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
  const [connectedScore, setConnectedScore] = useState(85);
  const [connectedPic, setConnectedPic] = useState<string | null>(null);

  useEffect(() => {
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timeZone.includes("Calcutta") || timeZone.includes("Kolkata") || timeZone.includes("Asia/Kolkata")) {
        setProxyCountry("IN");
      } else if (timeZone.includes("London") || timeZone.includes("Europe/London")) {
        setProxyCountry("GB");
      } else if (timeZone.includes("Paris") || timeZone.includes("Europe/Paris")) {
        setProxyCountry("FR");
      } else if (timeZone.includes("Berlin") || timeZone.includes("Europe/Berlin")) {
        setProxyCountry("DE");
      } else if (timeZone.includes("Australia") || timeZone.includes("Sydney")) {
        setProxyCountry("AU");
      } else if (timeZone.includes("Canada") || timeZone.includes("Toronto")) {
        setProxyCountry("CA");
      }
    } catch {}
  }, []);

  const reset = () => {
    setStep(1);
    setChoice(null);
    setTesting("idle");
    setScopesOpen(false);
    setSmtpHost("");
    setSmtpPort("587");
    setSmtpSsl(false);
    setSmtpLogin("");
    setSmtpPassword("");
    setImapHost("");
    setImapPort("993");
    setImapSsl(true);
    setImapLogin("");
    setImapPassword("");
    setEmailAddress("");
    setSenderName("");
    setLinkedinUsername("");
    setLinkedinPassword("");
    setProxyCountry("US");
    setActiveCheckpoint(null);
    setCheckpointCode("");
    setAuthIntentId("");
    setExtFlowState("idle");
    setExtError("");
    setAccountType("classic");
    setShowPassword(false);
    setConnectedScore(85);
    setConnectedPic(null);
  };

  const close = () => { reset(); onClose(); };

  const handleOAuthConnect = (provider: "gmail" | "outlook") => {
    const width = 600;
    const height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    const authUrl = `/api/connections/oauth/${provider === "gmail" ? "google" : "outlook"}/redirect`;
    const popup = window.open(
      authUrl,
      `Connect ${provider}`,
      `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`
    );

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      
      const isSuccess = event.data === "oauth_success" || (typeof event.data === "string" && event.data.startsWith("oauth_success:"));
      
      if (isSuccess) {
        window.removeEventListener("message", handleMessage);
        
        let email = "";
        let name = "";
        let score = 85;
        let pic = "";

        if (event.data.includes(":")) {
          try {
            const rawJson = event.data.substring(event.data.indexOf(":") + 1);
            const payload = JSON.parse(rawJson);
            email = payload.email || "";
            name = payload.displayName || payload.name || "";
            score = payload.healthScore ?? 85;
            pic = payload.profilePic || "";
          } catch (e) {
            console.error("Failed to parse OAuth success payload:", e);
          }
        }

        setEmailAddress(email);
        setSenderName(name);
        setConnectedScore(score);
        setConnectedPic(pic);

        toast.success(`${provider === "gmail" ? "Google" : "Outlook"} account connected successfully!`);
        onConnected();
        setStep(3);
      } else if (typeof event.data === "string" && event.data.startsWith("oauth_error:")) {
        window.removeEventListener("message", handleMessage);
        const err = event.data.replace("oauth_error:", "");
        toast.error(`Connection failed: ${err}`);
      }
    };

    window.addEventListener("message", handleMessage);
  };

  const handleTestSmtpConnection = async () => {
    if (!smtpHost || !smtpPort || !smtpLogin || !smtpPassword) {
      toast.error("Please fill in SMTP parameters (host, port, login, password) to test.");
      return;
    }
    setTesting("loading");
    try {
      const res = await fetch("/api/connections/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          smtpHost,
          smtpPort: parseInt(smtpPort, 10),
          smtpSsl,
          smtpLogin,
          smtpPassword
        })
      });
      const data = await res.json();
      if (data.success) {
        setTesting("success");
        toast.success("SMTP connection verified successfully!");
      } else {
        setTesting("error");
        toast.error(data.error || "Failed to verify SMTP settings.");
      }
    } catch {
      setTesting("error");
      toast.error("An error occurred while testing connection.");
    }
  };

  const handleSaveImapAccount = async () => {
    if (!emailAddress) {
      toast.error("Email address is required.");
      return;
    }
    try {
      const res = await fetch("/api/connections/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailAddress,
          displayName: senderName || emailAddress.split("@")[0],
          provider: "smtp_imap",
          senderName: senderName,
          smtpHost: smtpHost || undefined,
          smtpPort: smtpHost ? parseInt(smtpPort, 10) : undefined,
          smtpSsl: smtpHost ? smtpSsl : undefined,
          smtpLogin: smtpLogin || undefined,
          smtpPassword: smtpPassword || undefined,
          imapHost: imapHost || undefined,
          imapPort: imapHost ? parseInt(imapPort, 10) : undefined,
          imapSsl: imapHost ? imapSsl : undefined,
          imapLogin: imapLogin || undefined,
          imapPassword: imapPassword || undefined,
        })
      });

      const data = await res.json();
      if (data.success) {
        toast.success("IMAP/SMTP account connected successfully!");
        onConnected();
        setStep(3);
      } else {
        toast.error(data.error || "Failed to save account.");
      }
    } catch {
      toast.error("An error occurred while saving the IMAP/SMTP account.");
    }
  };

  const handleSaveLinkedIn = async () => {
    if (!linkedinUsername || !linkedinPassword) {
      toast.error("Username and Password are required.");
      return;
    }
    setTesting("loading");
    try {
      const res = await fetch("/api/connections/linkedin/intent/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: linkedinUsername,
          password: linkedinPassword,
          proxyCountry,
          accountType,
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (data.status === "completed") {
          setSenderName(data.fullName || "LinkedIn Profile");
          setConnectedPic(data.profilePictureUrl || "");
          toast.success("LinkedIn profile connected successfully!");
          onConnected();
          setStep(3);
        } else if (data.checkpoint) {
          setAuthIntentId(data.intentId);
          setActiveCheckpoint(data.checkpoint);
          setCheckpointCode("");
          setTesting("idle");
          toast.info(`Checkpoint required: ${data.checkpoint.type}`);
        } else {
          toast.success("LinkedIn session intent initialized.");
          setTesting("idle");
        }
      } else {
        toast.error(data.error || "Failed to initiate LinkedIn connection.");
        setTesting("error");
      }
    } catch {
      toast.error("An error occurred while connecting LinkedIn account.");
      setTesting("error");
    }
  };

  const handleSolveCheckpoint = async () => {
    if (!activeCheckpoint) return;
    if (activeCheckpoint.type !== "IN_APP_VALIDATION" && !checkpointCode) {
      toast.error("Please enter the checkpoint solution.");
      return;
    }
    setTesting("loading");
    try {
      const res = await fetch("/api/connections/linkedin/intent/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intentId: authIntentId,
          code: checkpointCode || "approved", // Use placeholder for App validations
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (data.status === "completed") {
          setSenderName(data.fullName || "LinkedIn Profile");
          setConnectedPic(data.profilePictureUrl || "");
          toast.success("LinkedIn profile connected successfully!");
          onConnected();
          setStep(3);
        } else if (data.checkpoint) {
          setAuthIntentId(data.intentId);
          setActiveCheckpoint(data.checkpoint);
          setCheckpointCode("");
          setTesting("idle");
          toast.info(`Next checkpoint challenge triggered: ${data.checkpoint.type}`);
        } else {
          toast.success("Checkpoint submitted successfully.");
          setTesting("idle");
        }
      } else {
        toast.error(data.error || "Failed to solve checkpoint.");
        setTesting("error");
      }
    } catch {
      toast.error("An error occurred while solving the checkpoint.");
      setTesting("error");
    }
  };

  // const handleSaveLinkedInCookie = async () => {
  //   if (!liAt || !jsessionid) {
  //     toast.error("li_at and jsessionid are required parameters.");
  //     return;
  //   }
  //   setTesting("loading");
  //   try {
  //     const res = await fetch("/api/connections/linkedin", {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({
  //         liAt,
  //         jsessionid,
  //         liA: liA || undefined,
  //         userAgent,
  //       })
  //     });

  //     const data = await res.json();
  //     if (data.success) {
  //       setSenderName(data.fullName || "LinkedIn Profile");
  //       setConnectedPic(data.profilePictureUrl || "");
  //       toast.success("LinkedIn profile connected successfully!");
  //       onConnected();
  //       setStep(3);
  //     } else {
  //       toast.error(data.error || "Failed to link LinkedIn account.");
  //       setTesting("error");
  //     }
  //   } catch {
  //     toast.error("An error occurred while connecting LinkedIn account.");
  //     setTesting("error");
  //   }
  // };

  const checkExtensionAndGetSession = () => {
    const isInstalled = document.documentElement.dataset.reachvoExtensionInstalled === "true";
    if (!isInstalled) {
      setExtFlowState("not_installed");
      return;
    }

    setExtFlowState("checking");

    const handleResponse = (e: Event) => {
      const response = (e as CustomEvent).detail;
      window.removeEventListener("REACHVO_GET_SESSION_RESPONSE", handleResponse);

      if (response && response.success) {
        handleConnectWithCookies(response.li_at, response.jsessionid, response.li_a);
      } else {
        setExtFlowState("prompt_login");
      }
    };

    window.addEventListener("REACHVO_GET_SESSION_RESPONSE", handleResponse);
    window.dispatchEvent(new CustomEvent("REACHVO_GET_SESSION_REQUEST"));
  };

  const handleConnectWithCookies = async (liAtVal: string, jsessionIdVal: string, liAVal?: string) => {
    setExtFlowState("connecting");
    try {
      const res = await fetch("/api/connections/linkedin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          liAt: liAtVal,
          jsessionid: jsessionIdVal,
          liA: liAVal || undefined,
          userAgent,
          proxyCountry,
          accountType,
        })
      });

      const data = await res.json();
      if (data.success) {
        setSenderName(data.fullName || "LinkedIn Profile");
        setConnectedPic(data.profilePictureUrl || "");
        toast.success("LinkedIn profile connected successfully!");
        onConnected();
        setStep(3);
      } else {
        setExtError(data.error || "Failed to link LinkedIn account.");
        setExtFlowState("error");
      }
    } catch {
      setExtError("An error occurred while connecting LinkedIn account.");
      setExtFlowState("error");
    }
  };

  useEffect(() => {
    if (choice === "linkedin_cookie" && step === 2) {
      setExtFlowState("idle");
    }
  }, [choice, step]);

  useEffect(() => {
    if (extFlowState !== "prompt_login") return;

    const interval = setInterval(() => {
      const handleResponse = (e: Event) => {
        const response = (e as CustomEvent).detail;
        window.removeEventListener("REACHVO_GET_SESSION_RESPONSE", handleResponse);

        if (response && response.success) {
          clearInterval(interval);
          handleConnectWithCookies(response.li_at, response.jsessionid, response.li_a);
        }
      };

      window.addEventListener("REACHVO_GET_SESSION_RESPONSE", handleResponse);
      window.dispatchEvent(new CustomEvent("REACHVO_GET_SESSION_REQUEST"));
    }, 2000);

    return () => clearInterval(interval);
  }, [extFlowState]);

  const hasCookieAccount = (linkedinAccounts || []).some((acc: any) => acc.isCookieBased);

  const choices = kind === "linkedin"
    ? [
        {
          key: "linkedin_cookie" as const,
          title: "Add via Extension",
          desc: "Link using cookies retrieved from the browser extension — no username or password required.",

          accent: "blue",
          icon: <Linkedin className="h-5 w-5" />,
          disabled: hasCookieAccount,
          disabledReason: "Only one LinkedIn account can be connected using the extension. To connect additional accounts, use the credentials flow."
        },
        {
          key: "linkedin" as const,
          title: "Add via Credentials",
          desc: "Link using LinkedIn credentials and security checkpoints.",
          accent: "blue",
          icon: <Linkedin className="h-5 w-5" />,
          disabled: false
        }
      ]
    : [
        { key: "gmail"   as const, title: "Gmail",         desc: "Connect via Google OAuth. Recommended for Gmail users.", accent: "red",   icon: <span className="font-bold">G</span>, disabled: false },
        { key: "outlook" as const, title: "Outlook",       desc: "Connect via Microsoft OAuth.",                            accent: "blue",  icon: <Mail className="h-5 w-5" />, disabled: false },
        { key: "imap"    as const, title: "IMAP / SMTP",   desc: "Connect any email provider using server credentials.",    accent: "muted", icon: <Server className="h-5 w-5" />, disabled: false },
      ];

  const accentClass = (accent: string) =>
    accent === "blue" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400"
    : accent === "red" ? "bg-red-500/15 text-red-600 dark:text-red-400"
    : "bg-muted text-muted-foreground";

  const isOAuth = choice && (choice === "gmail" || choice === "outlook");

  return (
    <Dialog open={!!kind} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {step > 1 && <button onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2) : s))} className="text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /></button>}
            {step === 1 && `Add ${kind === "linkedin" ? "LinkedIn" : "Email"} Account`}
            {step === 2 && (choice?.startsWith("linkedin") ? (activeCheckpoint ? "Verification Required" : "LinkedIn Account configuration") : isOAuth ? `Connect ${choice}` : "Enter IMAP/SMTP credentials")}
            {step === 3 && "Account connected"}
          </DialogTitle>
          {step === 1 && <DialogDescription>Pick how you want to connect.</DialogDescription>}
        </DialogHeader>

        {step === 1 && (
          <div className={cn("grid gap-3 py-2", kind === "linkedin" ? "sm:grid-cols-2" : "sm:grid-cols-3")}>
            {choices.map((c) => {
              const isDisabled = (c as any).disabled;
              return (
                <button
                  key={c.key}
                  disabled={isDisabled}
                  aria-label={c.desc}
                  title={c.desc}
                  onClick={() => { setChoice(c.key); setStep(2); }}
                  className={cn(
                    "rounded-xl border border-border/60 bg-card p-4 text-left transition-all duration-200 relative flex flex-col justify-between",
                    isDisabled ? "opacity-50 cursor-not-allowed select-none" : "cursor-pointer hover:border-primary/40 hover:shadow-md"
                  )}
                >
                  <div>
                    <div className={cn("mb-2 grid h-10 w-10 place-items-center rounded-md", accentClass(c.accent))}>{c.icon}</div>
                    <div className="text-sm font-semibold">{c.title}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{c.desc}</p>
                  </div>
                  {isDisabled && (c as any).disabledReason && (
                    <div className="mt-3 text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2 rounded border border-amber-500/20 leading-snug">
                      {(c as any).disabledReason}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {step === 2 && isOAuth && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 rounded-xl border border-border/60 p-4">
              <div className={cn("grid h-12 w-12 place-items-center rounded-md", accentClass(choice === "gmail" ? "red" : "blue"))}>
                {choice === "gmail" ? <span className="text-lg font-bold">G</span> : <Mail className="h-6 w-6" />}
              </div>
              <div>
                <div className="text-sm font-semibold capitalize">{choice}</div>
                <p className="text-xs text-muted-foreground">You'll be redirected to {choice} to authorize Reachvo. We request minimum required permissions only.</p>
              </div>
            </div>
            <div className="rounded-xl border border-border/60">
              <button onClick={() => setScopesOpen((v) => !v)} className="flex w-full items-center justify-between p-3 text-sm transition-all duration-200 hover:bg-muted/40">
                <span className="font-medium">What permissions do we request?</span>
                {scopesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {scopesOpen && (
                <ul className="space-y-1.5 border-t border-border/60 p-3 text-xs text-muted-foreground">
                  {(choice === "gmail"
                    ? ["gmail.send (send mail on your behalf)", "gmail.readonly (read replies & threads)", "userinfo.email (verify identity)"]
                    : ["Mail.Send (send mail on your behalf)", "Mail.Read (read replies & threads)", "User.Read (verify identity)"]
                  ).map((s) => <li key={s} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 text-emerald-500" /> {s}</li>)}
                </ul>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={close}>Cancel</Button>
              <Button className="bg-gradient-primary text-primary-foreground" onClick={() => handleOAuthConnect(choice as "gmail" | "outlook")}>Continue to OAuth →</Button>
            </DialogFooter>
          </div>
        )}

        {step === 2 && choice === "linkedin_cookie" && (
          <div className="space-y-6 py-4 flex flex-col items-center justify-center text-center min-h-[240px] animate-in fade-in-50 duration-200">
            {extFlowState === "idle" && (
              <div className="space-y-4 w-full text-left">
                <div className="text-center font-semibold text-sm mb-2">Configure Connection Settings</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Proxy Location (Country)</Label>
                    <Select value={proxyCountry} onValueChange={setProxyCountry}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        {COUNTRIES.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {c.name} ({c.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">LinkedIn Account Type</Label>
                    <Select value={accountType} onValueChange={(val: any) => setAccountType(val)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select account type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="classic">Standard Account (Classic)</SelectItem>
                        <SelectItem value="sales_navigator">Sales Navigator</SelectItem>
                        <SelectItem value="recruiter">LinkedIn Recruiter</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <p className="text-[10px] text-muted-foreground leading-relaxed bg-blue-500/5 border border-blue-500/10 p-2.5 rounded-lg">
                  Route cookie authentication traffic through the selected regional proxy to prevent anti-fraud locking.
                </p>

                <DialogFooter className="pt-2">
                  <Button variant="outline" onClick={() => setStep(1)}>Go Back</Button>
                  <Button className="bg-gradient-primary text-primary-foreground font-semibold" onClick={checkExtensionAndGetSession}>
                    Connect via Extension
                  </Button>
                </DialogFooter>
              </div>
            )}

            {extFlowState === "checking" && (
              <div className="space-y-3">
                <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                <div className="text-sm font-semibold">Connecting to Extension...</div>
                <p className="text-xs text-muted-foreground">Checking Reachvo Assistant installation and active LinkedIn session.</p>
              </div>
            )}

            {extFlowState === "not_installed" && (
              <div className="space-y-4">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-500/10 text-red-600 animate-bounce">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold">Extension Required</div>
                  <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">Please install the Reachvo Assistant Chrome extension to connect your LinkedIn account automatically.</p>
                </div>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => setStep(1)}>Go Back</Button>
                  <a
                    href="https://chromewebstore.google.com"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button className="bg-gradient-primary text-primary-foreground font-semibold">
                      Install Extension
                    </Button>
                  </a>
                  <Button variant="ghost" onClick={checkExtensionAndGetSession}>Retry</Button>
                </div>
              </div>
            )}

            {extFlowState === "prompt_login" && (
              <div className="space-y-4">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-500/10 text-amber-600">
                  <ShieldCheck className="h-6 w-6 animate-pulse" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold">Sign in to LinkedIn</div>
                  <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">We couldn't detect an active LinkedIn session. Please sign in to LinkedIn in a new tab, and we'll automatically connect once you're logged in.</p>
                </div>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => setStep(1)}>Go Back</Button>
                  <a
                    href="https://www.linkedin.com/login"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button className="bg-gradient-primary text-primary-foreground font-semibold">
                      Sign In to LinkedIn
                    </Button>
                  </a>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground bg-muted p-2 rounded-md">
                  <Loader2 className="h-3 w-3 animate-spin text-primary" />
                  Waiting for you to sign in...
                </div>
              </div>
            )}

            {extFlowState === "connecting" && (
              <div className="space-y-3">
                <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
                <div className="text-sm font-semibold">Importing LinkedIn Session...</div>
                <p className="text-xs text-muted-foreground">Syncing cookies and validating connection with Unipile.</p>
              </div>
            )}

            {extFlowState === "error" && (
              <div className="space-y-4">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-500/10 text-red-600">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold">Connection Failed</div>
                  <p className="text-xs text-red-500 max-w-sm">{extError}</p>
                </div>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => setStep(1)}>Cancel</Button>
                  <Button className="bg-gradient-primary text-primary-foreground font-semibold" onClick={checkExtensionAndGetSession}>
                    Try Again
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 2 && choice === "linkedin" && (
          <div className="space-y-4 py-2 animate-in fade-in-50 duration-200">
            {activeCheckpoint ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-300">
                  <div className="font-semibold flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="h-4 w-4 text-amber-600" />
                    Security Checkpoint Required ({activeCheckpoint.type})
                  </div>
                  {activeCheckpoint.type === "CAPTCHA" && (
                    <p className="text-xs text-muted-foreground mb-3">Please solve the CAPTCHA image challenge below to continue linking your account.</p>
                  )}
                  {activeCheckpoint.type === "IN_APP_VALIDATION" && (
                    <p className="text-xs text-muted-foreground">Open your official LinkedIn app on your mobile device and tap "Yes" to approve this login session, then click Verify below.</p>
                  )}
                  {activeCheckpoint.type !== "CAPTCHA" && activeCheckpoint.type !== "IN_APP_VALIDATION" && (
                    <p className="text-xs text-muted-foreground">LinkedIn has sent a verification code to your email or phone number. Please enter it below.</p>
                  )}
                </div>

                {activeCheckpoint.type === "CAPTCHA" && activeCheckpoint.payload?.data && (
                  <div className="flex flex-col items-center justify-center p-4 border border-border/60 bg-muted/40 rounded-xl">
                    <img src={activeCheckpoint.payload.data} alt="CAPTCHA Challenge" className="max-h-36 rounded shadow-sm object-contain" />
                  </div>
                )}

                {activeCheckpoint.type !== "IN_APP_VALIDATION" && (
                  <Field label={activeCheckpoint.type === "CAPTCHA" ? "Enter CAPTCHA Solution" : "Enter Verification Code"}>
                    <Input
                      placeholder={activeCheckpoint.type === "CAPTCHA" ? "Enter characters seen above" : "e.g. 123456"}
                      value={checkpointCode}
                      onChange={(e) => setCheckpointCode(e.target.value)}
                    />
                  </Field>
                )}

                <DialogFooter className="gap-2">
                  <Button variant="outline" onClick={() => setActiveCheckpoint(null)} disabled={testing === "loading"}>Restart</Button>
                  <Button className="bg-gradient-primary text-primary-foreground font-semibold" onClick={handleSolveCheckpoint} disabled={testing === "loading"}>
                    {testing === "loading" ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Verifying…</> : "Verify & Connect"}
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="LinkedIn Username / Email"><Input placeholder="you@example.com" value={linkedinUsername} onChange={(e) => setLinkedinUsername(e.target.value)} /></Field>
                  <Field label="LinkedIn Password">
                    <div className="relative flex items-center">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={linkedinPassword}
                        onChange={(e) => setLinkedinPassword(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 text-muted-foreground hover:text-foreground cursor-pointer focus:outline-none"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </Field>
                  
                  <div className="space-y-1.5">
                    <Label className="text-xs">Proxy Location (Country)</Label>
                    <Select value={proxyCountry} onValueChange={setProxyCountry}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        {COUNTRIES.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {c.name} ({c.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">LinkedIn Account Type</Label>
                    <Select value={accountType} onValueChange={(val: any) => setAccountType(val)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select account type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="classic">Standard Account (Classic)</SelectItem>
                        <SelectItem value="sales_navigator">Sales Navigator</SelectItem>
                        <SelectItem value="recruiter">LinkedIn Recruiter</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed bg-blue-500/5 border border-blue-500/10 p-3 rounded-lg">
                  <strong>Recommended:</strong> Select the country where this LinkedIn profile is most frequently used. Selecting the correct location routes traffic through a regional proxy to prevent anti-fraud locking or verification challenges.
                </p>

                <DialogFooter>
                  <Button variant="outline" onClick={close}>Cancel</Button>
                  <Button className="bg-gradient-primary text-primary-foreground font-semibold" onClick={handleSaveLinkedIn} disabled={testing === "loading"}>
                    {testing === "loading" ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Connecting…</> : "Connect Profile"}
                  </Button>
                </DialogFooter>
              </div>
            )}
          </div>
        )}

        {step === 2 && choice === "imap" && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Email Address"><Input placeholder="you@example.com" value={emailAddress} onChange={(e) => setEmailAddress(e.target.value)} /></Field>
              <Field label="Sender Display Name"><Input placeholder="Your Name" value={senderName} onChange={(e) => setSenderName(e.target.value)} /></Field>
              <Field label="IMAP Host"><Input placeholder="imap.example.com" value={imapHost} onChange={(e) => setImapHost(e.target.value)} /></Field>
              <Field label="IMAP Port"><Input placeholder="993" value={imapPort} onChange={(e) => setImapPort(e.target.value)} /></Field>
              <Field label="IMAP Login"><Input placeholder="you@example.com (defaults to Email)" value={imapLogin} onChange={(e) => setImapLogin(e.target.value)} /></Field>
              <Field label="IMAP Password"><Input type="password" placeholder="••••••••" value={imapPassword} onChange={(e) => setImapPassword(e.target.value)} /></Field>
              <Field label="SMTP Host"><Input placeholder="smtp.example.com" value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} /></Field>
              <Field label="SMTP Port"><Input placeholder="587" value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} /></Field>
              <Field label="SMTP Login"><Input placeholder="you@example.com (defaults to Email)" value={smtpLogin} onChange={(e) => setSmtpLogin(e.target.value)} /></Field>
              <Field label="SMTP Password"><Input type="password" placeholder="••••••••" value={smtpPassword} onChange={(e) => setSmtpPassword(e.target.value)} /></Field>
            </div>
            <div className="flex items-center gap-4 py-1">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="imapSsl" checked={imapSsl} onChange={(e) => setImapSsl(e.target.checked)} className="rounded" />
                <Label htmlFor="imapSsl" className="text-xs">IMAP SSL/TLS</Label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="smtpSsl" checked={smtpSsl} onChange={(e) => setSmtpSsl(e.target.checked)} className="rounded" />
                <Label htmlFor="smtpSsl" className="text-xs">SMTP SSL/TLS</Label>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleTestSmtpConnection}
                disabled={testing === "loading"}
              >
                {testing === "loading" ? <><Loader2 className="mr-1 h-4 w-4 animate-spin" /> Testing…</> : "Test SMTP Connection"}
              </Button>
              {testing === "success" && <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="h-3 w-3" /> SMTP connection successful</span>}
              {testing === "error" && <span className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400"><AlertCircle className="h-3 w-3" /> Connection failed</span>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={close}>Cancel</Button>
              <Button className="bg-gradient-primary text-primary-foreground" onClick={handleSaveImapAccount}>Save Account</Button>
            </DialogFooter>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 py-2">
            <div className="flex flex-col items-center gap-3 py-4">
              <div className="grid h-14 w-14 animate-in zoom-in-50 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="text-center">
                <div className="text-sm font-semibold">Account connected</div>
                <p className="text-xs text-muted-foreground">Your account is ready to use in campaigns.</p>
              </div>
            </div>
            <Card className="border-border/60">
              <CardContent className="space-y-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="h-11 w-11">
                      {connectedPic && <AvatarImage src={connectedPic} alt={emailAddress || "Profile"} />}
                      <AvatarFallback className="bg-gradient-primary text-xs text-primary-foreground">
                        {choice === "linkedin" ? "LI" : (emailAddress || "EM").substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1 rounded-full bg-background p-0.5 ring-2 ring-background">
                      <ProviderMiniLogo provider={choice === "linkedin" ? "LinkedIn" : choice || "IMAP"} />
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{choice === "linkedin" ? senderName || "LinkedIn Account" : emailAddress || "Email Account"}</div>
                    <div className="text-xs text-muted-foreground capitalize">{choice}</div>
                  </div>
                </div>
                <DeliverabilityBar score={choice === "linkedin" ? 85 : connectedScore} />
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><Sparkles className="h-3 w-3 text-primary" /> Score will improve as warmup progresses.</p>
              </CardContent>
            </Card>
            <DialogFooter>
              <Button className="bg-gradient-primary text-primary-foreground" onClick={close}>Done</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
