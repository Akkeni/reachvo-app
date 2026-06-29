// Mock data + real API integration scaffolding for the Email Warmup Detail page.

export type WarmupStatus = "Active" | "Paused" | "Warming" | "Needs attention";
export type DnsStatus = "Valid" | "Invalid" | "Missing" | "Pending";

export type WarmupDetail = {
  id: string;
  email: string;
  displayName: string;
  provider: "Gmail" | "Outlook" | "Custom SMTP";
  status: WarmupStatus;
  enabled: boolean;
  lastActivity: string;

  stats: {
    totalSent: number;
    totalReplies: number;
    replyRate: number;
    spamPlaced: number;
    spamRate: number;
    inboxRate: number;
    reputationScore: number;
    reputationLevel: "Excellent" | "Good" | "Average" | "Poor";
    lifetime: { sent: number; replies: number; recovered: number };
  };

  history: { day: string; sent: number; replies: number; spam: number; inbox: number; reputation: number }[];

  providerBreakdown: { name: string; inbox: number; promotions: number; spam: number }[];

  config: {
    initialDaily: number;
    rampUp: number;
    maxDaily: number;
  };

  dns: {
    record: "SPF" | "DKIM" | "DMARC" | "MX";
    status: DnsStatus;
    description: string;
    validation: string;
    checkedAt: string;
  }[];

  activity: {
    id: string;
    timestamp: string;
    type: "Sent" | "Reply" | "Spam" | "Recovered" | "Inbox" | "Queued";
    recipient: string;
    status: "success" | "pending" | "warning" | "failed";
    description: string;
  }[];

  health: {
    overall: "Healthy" | "Watch" | "At risk";
    deliverabilityTrend: number;
    spamTrend: number;
    replyTrend: number;
    warnings: string[];
    recommendations: string[];
  };
};

const history = Array.from({ length: 30 }, (_, i) => ({
  day: `D${i + 1}`,
  sent: 14 + Math.round(Math.min(40, i * 1.2) + Math.sin(i / 2) * 3),
  replies: 6 + Math.round(Math.sin(i / 3) * 3 + i * 0.4),
  spam: Math.max(0, 4 - Math.round(i / 8) + Math.round(Math.sin(i / 4) * 1.2)),
  inbox: Math.min(98, 70 + Math.round(i * 0.8 + Math.sin(i / 2) * 4)),
  reputation: Math.min(99, 60 + Math.round(i * 1.1 + Math.cos(i / 3) * 3)),
}));

const base: WarmupDetail = {
  id: "w1",
  email: "alex@reachvo.com",
  displayName: "Alex Rivera",
  provider: "Gmail",
  status: "Active",
  enabled: true,
  lastActivity: "3 min ago",
  stats: {
    totalSent: 842,
    totalReplies: 318,
    replyRate: 37.8,
    spamPlaced: 14,
    spamRate: 1.7,
    inboxRate: 94.2,
    reputationScore: 94,
    reputationLevel: "Excellent",
    lifetime: { sent: 4128, replies: 1812, recovered: 142 },
  },
  history,
  providerBreakdown: [
    { name: "Gmail", inbox: 96, promotions: 3, spam: 1 },
    { name: "Outlook", inbox: 91, promotions: 6, spam: 3 },
    { name: "Yahoo", inbox: 88, promotions: 8, spam: 4 },
    { name: "Other", inbox: 93, promotions: 5, spam: 2 },
  ],
  config: { initialDaily: 12, rampUp: 4, maxDaily: 80 },
  dns: [
    { record: "SPF",   status: "Valid",   description: "Sender Policy Framework",           validation: "v=spf1 include:_spf.google.com ~all", checkedAt: "12 min ago" },
    { record: "DKIM",  status: "Valid",   description: "DomainKeys signing key",             validation: "Selector 'google' verified",          checkedAt: "12 min ago" },
    { record: "DMARC", status: "Valid",   description: "Domain authentication policy",       validation: "p=quarantine; rua=mailto:dmarc@…",    checkedAt: "12 min ago" },
    { record: "MX",    status: "Valid",   description: "Mail exchange routing",              validation: "10 smtp.google.com",                  checkedAt: "12 min ago" },
  ],
  activity: [
    { id: "h1", timestamp: "3 min ago",  type: "Reply",     recipient: "warmup-net@gmail.com",    status: "success", description: "Reply received from warmup peer" },
    { id: "h2", timestamp: "18 min ago", type: "Inbox",     recipient: "Outlook · m.kelly@…",     status: "success", description: "Placed in primary inbox" },
    { id: "h3", timestamp: "42 min ago", type: "Sent",      recipient: "warmup-net@outlook.com",  status: "success", description: "Warmup conversation sent" },
    { id: "h4", timestamp: "1h ago",     type: "Recovered", recipient: "Yahoo · j.diaz@…",        status: "success", description: "Moved from spam to inbox" },
    { id: "h5", timestamp: "2h ago",     type: "Spam",      recipient: "Outlook · r.kim@…",       status: "warning", description: "Landed in junk folder — auto recovery scheduled" },
    { id: "h6", timestamp: "3h ago",     type: "Queued",    recipient: "warmup-net@gmail.com",    status: "pending", description: "Send queued for 16:30" },
    { id: "h7", timestamp: "Yesterday",  type: "Sent",      recipient: "warmup-net@protonmail",   status: "success", description: "Warmup conversation sent" },
  ],
  health: {
    overall: "Healthy",
    deliverabilityTrend: 4.2,
    spamTrend: -1.1,
    replyTrend: 6.8,
    warnings: [],
    recommendations: [
      "Increase daily ramp to 5 to accelerate volume safely.",
      "Add a secondary sending domain to diversify reputation.",
    ],
  },
};

export function getWarmupDetail(id: string): WarmupDetail {
  return { ...base, id, email: id === "w1" ? base.email : `${id}@reachvo.com` };
}
