// Mock data + real API integration scaffolding for the Campaign Detail page.
// The real API calls are intentionally commented out so they can be enabled later
// without rewriting page logic.
//
// Enable real API by:
//   1. Uncommenting the fetch helpers below
//   2. Replacing `getCampaignDetail(id)` body with the API call
//   3. Removing the mock branch

export type CampaignChannel = "Email" | "LinkedIn" | "Multi-channel";
export type CampaignStatus = "Active" | "Paused" | "Draft" | "Completed";

export type RecipientStatus =
  | "Pending"
  | "Sent"
  | "Delivered"
  | "Opened"
  | "Clicked"
  | "Replied"
  | "Bounced"
  | "Unsubscribed"
  | "Failed";

export type CampaignDetail = {
  id: string;
  name: string;
  status: CampaignStatus;
  channel: CampaignChannel;
  folder?: string;
  createdAt: string;
  updatedAt: string;

  performance: {
    enrolled: number;
    dispatched: number;
    emailsSent: number;
    linkedinActions: number;
    opens: number;
    openRate: number;
    clicks: number;
    ctr: number;
    ctor: number;
    replies: number;
    replyRate: number;
    bounces: number;
    bounceRate: number;
    failed: number;
    unsubscribed: number;
    inQueue: number;
    nextSendAt: string;
  };

  email?: {
    sent: number;
    opens: number;
    openRate: number;
    clicks: number;
    ctr: number;
    ctor: number;
    replies: number;
    replyRate: number;
    hardBounces: number;
    softBounces: number;
    failed: number;
  };

  linkedin?: {
    invitesSent: number;
    invitesAccepted: number;
    acceptanceRate: number;
    messagesSent: number;
    replies: number;
    profileVisits: number;
    follows: number;
    failed: number;
  };

  progress: { stage: string; count: number; pct: number }[];

  recipients: {
    id: string;
    name: string;
    email?: string;
    linkedin?: string;
    channel: CampaignChannel;
    step: string;
    status: RecipientStatus;
    opens: number;
    clicks: number;
    replies: number;
    bounce?: { type: "hard" | "soft"; reason: string } | null;
    unsubscribed: boolean;
    error?: string;
    scheduledAt?: string;
  }[];

  activity: {
    id: string;
    timestamp: string;
    prospect: string;
    step: string;
    action: string;
    channel: CampaignChannel;
    status: "success" | "pending" | "failed";
    error?: string;
    scheduledAt?: string;
  }[];

  insights: {
    bestStep: string;
    topReplyStep: string;
    avgResponseHours: number;
    bestChannel: CampaignChannel;
    trend: { day: string; sent: number; replies: number; opens: number }[];
    health: { label: string; level: "good" | "warning" | "critical"; detail: string }[];
  };
};

const trend = Array.from({ length: 14 }, (_, i) => ({
  day: `D${i + 1}`,
  sent: 60 + Math.round(Math.sin(i / 2) * 18 + i * 4),
  opens: 28 + Math.round(Math.cos(i / 2.5) * 10 + i * 2),
  replies: 4 + Math.round(Math.sin(i / 3) * 3 + i * 0.3),
}));

// ---- Insights (Phase 2 — used by redesigned Insights tab) ----
export type InsightsBundle = {
  funnel: { step: string; sent: number; replied: number; rate: number; drop?: number; tone: "primary" | "muted" | "danger"; best?: boolean }[];
  perStep: { step: string; type: "LinkedIn" | "Email"; sent: number; opened: number; replied: number; bounce: number; replyRate: number }[];
  channels: {
    linkedin: { sent: number; replyRate: number; bounceRate: number };
    email: { sent: number; replyRate: number; bounceRate: number };
  };
  sentiment: { positive: number; neutral: number; negative: number };
  // 7 days (Mon-Sun) × 4 windows (Morning/Midday/Afternoon/Evening)
  heatmap: { values: number[][]; bestDay: number; bestSlot: number };
  trend7: { day: string; replies: number; bounces: number }[];
  trend14: { day: string; replies: number; bounces: number }[];
  trend30: { day: string; replies: number; bounces: number }[];
};

function buildTrend(n: number) {
  return Array.from({ length: n }, (_, i) => ({
    day: `D${i + 1}`,
    replies: 6 + Math.round(Math.sin(i / 2.5) * 4 + i * 0.4),
    bounces: 2 + Math.round(Math.cos(i / 3) * 1.5 + (i > n - 4 ? 2 : 0)),
  }));
}

export const insightsBundle: InsightsBundle = {
  funnel: [
    { step: "Connection Request", sent: 1200, replied: 0, rate: 0, tone: "muted" },
    { step: "Intro Message", sent: 840, replied: 42, rate: 5.0, drop: 30, tone: "primary" },
    { step: "Value Follow-up", sent: 720, replied: 86, rate: 12.0, drop: 14, tone: "primary", best: true },
    { step: "Case Study", sent: 410, replied: 18, rate: 4.4, drop: 43, tone: "muted" },
    { step: "Break-up Email", sent: 320, replied: 6, rate: 1.9, drop: 22, tone: "danger" },
  ],
  perStep: [
    { step: "Value Follow-up", type: "Email", sent: 720, opened: 412, replied: 86, bounce: 8, replyRate: 12.0 },
    { step: "Intro Message", type: "LinkedIn", sent: 840, opened: 612, replied: 42, bounce: 0, replyRate: 5.0 },
    { step: "Case Study", type: "Email", sent: 410, opened: 184, replied: 18, bounce: 6, replyRate: 4.4 },
    { step: "Connection Request", type: "LinkedIn", sent: 1200, opened: 0, replied: 0, bounce: 0, replyRate: 0 },
    { step: "Break-up Email", type: "Email", sent: 320, opened: 121, replied: 6, bounce: 4, replyRate: 1.9 },
  ],
  channels: {
    linkedin: { sent: 2040, replyRate: 6.2, bounceRate: 0 },
    email: { sent: 1450, replyRate: 7.6, bounceRate: 1.2 },
  },
  sentiment: { positive: 118, neutral: 142, negative: 58 },
  heatmap: {
    values: [
      // Morning, Midday, Afternoon, Evening
      [3, 8, 12, 6],   // Mon
      [5, 14, 22, 9],  // Tue
      [7, 18, 28, 11], // Wed
      [6, 12, 20, 8],  // Thu
      [4, 9, 14, 5],   // Fri
      [1, 2, 3, 1],    // Sat
      [1, 2, 2, 1],    // Sun
    ],
    bestDay: 2,
    bestSlot: 2,
  },
  trend7: buildTrend(7),
  trend14: buildTrend(14),
  trend30: buildTrend(30),
};

const baseDetail: CampaignDetail = {
  id: "cam1",
  name: "Q1 SaaS founders — connect + value",
  status: "Active",
  channel: "Multi-channel",
  folder: "Q1 Outbound",
  createdAt: "May 14, 2026 · 09:24",
  updatedAt: "Jun 24, 2026 · 14:08",
  performance: {
    enrolled: 2400,
    dispatched: 4128,
    emailsSent: 2880,
    linkedinActions: 1248,
    opens: 1641,
    openRate: 57,
    clicks: 412,
    ctr: 14.3,
    ctor: 25.1,
    replies: 318,
    replyRate: 11.0,
    bounces: 42,
    bounceRate: 1.4,
    failed: 18,
    unsubscribed: 12,
    inQueue: 184,
    nextSendAt: "Today · 4:30 PM",
  },
  email: {
    sent: 2880,
    opens: 1641,
    openRate: 57,
    clicks: 412,
    ctr: 14.3,
    ctor: 25.1,
    replies: 218,
    replyRate: 7.6,
    hardBounces: 28,
    softBounces: 14,
    failed: 9,
  },
  linkedin: {
    invitesSent: 820,
    invitesAccepted: 612,
    acceptanceRate: 74.6,
    messagesSent: 428,
    replies: 100,
    profileVisits: 1242,
    follows: 84,
    failed: 9,
  },
  progress: [
    { stage: "Enrolled", count: 2400, pct: 100 },
    { stage: "Scheduled", count: 2284, pct: 95 },
    { stage: "Sent", count: 2128, pct: 89 },
    { stage: "Delivered", count: 2086, pct: 87 },
    { stage: "Opened", count: 1641, pct: 68 },
    { stage: "Clicked", count: 412, pct: 17 },
    { stage: "Replied", count: 318, pct: 13 },
    { stage: "Completed", count: 1842, pct: 77 },
  ],
  recipients: [
    { id: "r1", name: "Sarah Chen", email: "sarah@linear.app", linkedin: "linkedin.com/in/sarahchen", channel: "Multi-channel", step: "Step 3 · Follow-up email", status: "Replied", opens: 4, clicks: 2, replies: 1, bounce: null, unsubscribed: false },
    { id: "r2", name: "Marcus Webb", email: "marcus@loom.com", linkedin: "linkedin.com/in/mwebb", channel: "LinkedIn", step: "Step 2 · LinkedIn DM", status: "Opened", opens: 2, clicks: 0, replies: 0, bounce: null, unsubscribed: false },
    { id: "r3", name: "Priya Patel", email: "priya@notion.so", channel: "Email", step: "Step 1 · Intro email", status: "Sent", opens: 0, clicks: 0, replies: 0, bounce: null, unsubscribed: false, scheduledAt: "Today · 4:30 PM" },
    { id: "r4", name: "James O'Connor", email: "james@pitch.com", channel: "Email", step: "Step 2 · Value email", status: "Clicked", opens: 3, clicks: 1, replies: 0, bounce: null, unsubscribed: false },
    { id: "r5", name: "Aisha Khan", email: "aisha@vercel.com", linkedin: "linkedin.com/in/aishakhan", channel: "Multi-channel", step: "Step 4 · Break-up email", status: "Bounced", opens: 0, clicks: 0, replies: 0, bounce: { type: "hard", reason: "Mailbox does not exist" }, unsubscribed: false, error: "550 5.1.1 user unknown" },
    { id: "r6", name: "Daniel Park", email: "daniel@cron.com", channel: "Email", step: "Step 1 · Intro email", status: "Unsubscribed", opens: 1, clicks: 0, replies: 0, bounce: null, unsubscribed: true },
    { id: "r7", name: "Lena Wright", linkedin: "linkedin.com/in/lenawright", channel: "LinkedIn", step: "Step 1 · Connect", status: "Pending", opens: 0, clicks: 0, replies: 0, bounce: null, unsubscribed: false, scheduledAt: "Tomorrow · 9:00 AM" },
    { id: "r8", name: "Tom Becker", email: "tom@plaid.com", channel: "Email", step: "Step 2 · Value email", status: "Failed", opens: 0, clicks: 0, replies: 0, bounce: null, unsubscribed: false, error: "SMTP timeout — retrying" },
  ],
  activity: [
    { id: "a1", timestamp: "12 min ago", prospect: "Sarah Chen", step: "Step 3", action: "Reply received", channel: "Email", status: "success" },
    { id: "a2", timestamp: "38 min ago", prospect: "James O'Connor", step: "Step 2", action: "Link clicked", channel: "Email", status: "success" },
    { id: "a3", timestamp: "1h ago", prospect: "Aisha Khan", step: "Step 4", action: "Email bounced", channel: "Email", status: "failed", error: "Hard bounce — 550 user unknown" },
    { id: "a4", timestamp: "2h ago", prospect: "Marcus Webb", step: "Step 2", action: "Message opened", channel: "LinkedIn", status: "success" },
    { id: "a5", timestamp: "3h ago", prospect: "Priya Patel", step: "Step 1", action: "Email queued", channel: "Email", status: "pending", scheduledAt: "Today · 4:30 PM" },
    { id: "a6", timestamp: "5h ago", prospect: "Tom Becker", step: "Step 2", action: "Send failed", channel: "Email", status: "failed", error: "SMTP timeout" },
    { id: "a7", timestamp: "Yesterday", prospect: "Lena Wright", step: "Step 1", action: "Invitation queued", channel: "LinkedIn", status: "pending", scheduledAt: "Tomorrow · 9:00 AM" },
    { id: "a8", timestamp: "Yesterday", prospect: "Daniel Park", step: "Step 1", action: "Unsubscribed", channel: "Email", status: "success" },
  ],
  insights: {
    bestStep: "Step 3 · Follow-up email",
    topReplyStep: "Step 3 · Follow-up email",
    avgResponseHours: 18.4,
    bestChannel: "Email",
    trend,
    health: [
      { label: "Deliverability", level: "good", detail: "Bounce rate 1.4% — well within healthy range." },
      { label: "Reply velocity", level: "good", detail: "Trending +12% week over week." },
      { label: "Sending pace", level: "warning", detail: "184 messages queued past their scheduled window." },
    ],
  },
};

export function getCampaignDetail(id: string): CampaignDetail {
  return { ...baseDetail, id, name: id === "cam1" ? baseDetail.name : `Campaign ${id}` };
}
