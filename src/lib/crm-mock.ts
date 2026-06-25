import type { LucideIcon } from "lucide-react";
import { MessageSquare, Eye, UserPlus, FileText, CheckCircle2, Send } from "lucide-react";

export type Contact = {
  id: string;
  name: string;
  initials: string;
  title: string;
  company: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  linkedinStatus: "connected" | "pending" | "not_connected";
  leadScore: number;
  hot: boolean;
  campaigns: number;
  lastActivity: string;
};

export const contacts: Contact[] = [
  { id: "demo", name: "Sarah Chen", initials: "SC", title: "VP Marketing", company: "Linear", email: "sarah@linear.app", phone: "+1 (415) 555-0182", location: "San Francisco, CA", linkedinUrl: "linkedin.com/in/sarahchen", linkedinStatus: "connected", leadScore: 92, hot: true, campaigns: 2, lastActivity: "2h ago" },
  { id: "c2", name: "Marcus Webb", initials: "MW", title: "Founder & CEO", company: "Loom", email: "marcus@loom.com", phone: "+1 (650) 555-0144", location: "New York, NY", linkedinUrl: "linkedin.com/in/marcuswebb", linkedinStatus: "connected", leadScore: 88, hot: true, campaigns: 1, lastActivity: "5h ago" },
  { id: "c3", name: "Priya Patel", initials: "PP", title: "Head of Growth", company: "Notion", email: "priya@notion.so", phone: "+1 (415) 555-0173", location: "London, UK", linkedinUrl: "linkedin.com/in/priyapatel", linkedinStatus: "pending", leadScore: 71, hot: false, campaigns: 1, lastActivity: "1d ago" },
  { id: "c4", name: "James O'Connor", initials: "JO", title: "Director of Sales", company: "Pitch", email: "james@pitch.com", phone: "+44 20 7946 0958", location: "Berlin, DE", linkedinUrl: "linkedin.com/in/jamesoc", linkedinStatus: "connected", leadScore: 84, hot: true, campaigns: 3, lastActivity: "1d ago" },
  { id: "c5", name: "Aisha Khan", initials: "AK", title: "VP Sales", company: "Vercel", email: "aisha@vercel.com", phone: "+1 (415) 555-0199", location: "Toronto, CA", linkedinUrl: "linkedin.com/in/aishakhan", linkedinStatus: "connected", leadScore: 68, hot: false, campaigns: 1, lastActivity: "2d ago" },
  { id: "c6", name: "Daniel Park", initials: "DP", title: "Founder", company: "Cron", email: "daniel@cron.com", phone: "+1 (212) 555-0117", location: "Seoul, KR", linkedinUrl: "linkedin.com/in/danielpark", linkedinStatus: "not_connected", leadScore: 42, hot: false, campaigns: 0, lastActivity: "3d ago" },
  { id: "c7", name: "Elena Rodriguez", initials: "ER", title: "Head of Marketing", company: "Raycast", email: "elena@raycast.com", phone: "+34 91 555 0123", location: "Madrid, ES", linkedinUrl: "linkedin.com/in/elenar", linkedinStatus: "pending", leadScore: 76, hot: false, campaigns: 1, lastActivity: "4d ago" },
  { id: "c8", name: "Tomás Silva", initials: "TS", title: "Founder & CTO", company: "Linear", email: "tomas@linear.app", phone: "+55 11 5555 0199", location: "São Paulo, BR", linkedinUrl: "linkedin.com/in/tomass", linkedinStatus: "connected", leadScore: 81, hot: true, campaigns: 2, lastActivity: "6d ago" },
];

export const pipelineStages = [
  { key: "prospect", label: "Prospect", color: "bg-muted text-foreground" },
  { key: "invited", label: "Invite Sent", color: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  { key: "connected", label: "Connected", color: "bg-purple-500/15 text-purple-600 dark:text-purple-400" },
  { key: "in_sequence", label: "In Sequence", color: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400" },
  { key: "replied", label: "Replied", color: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  { key: "meeting", label: "Meeting Booked", color: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
] as const;

type PipelineCard = { id: string; name: string; initials: string; company: string; campaign: string; days: number; stage: string };

export const pipelineCards: PipelineCard[] = [
  { id: "p1", name: "Sarah Chen", initials: "SC", company: "Linear", campaign: "Q1 SaaS founders", days: 2, stage: "prospect" },
  { id: "p2", name: "Marcus Webb", initials: "MW", company: "Loom", campaign: "Q1 SaaS founders", days: 1, stage: "prospect" },
  { id: "p3", name: "Priya Patel", initials: "PP", company: "Notion", campaign: "Outbound MKT", days: 4, stage: "prospect" },
  { id: "p4", name: "James O'Connor", initials: "JO", company: "Pitch", campaign: "Q1 SaaS founders", days: 3, stage: "invited" },
  { id: "p5", name: "Aisha Khan", initials: "AK", company: "Vercel", campaign: "VC intros", days: 5, stage: "invited" },
  { id: "p6", name: "Daniel Park", initials: "DP", company: "Cron", campaign: "Outbound MKT", days: 2, stage: "invited" },
  { id: "p7", name: "Elena Rodriguez", initials: "ER", company: "Raycast", campaign: "Q1 SaaS founders", days: 6, stage: "connected" },
  { id: "p8", name: "Tomás Silva", initials: "TS", company: "Linear", campaign: "Q1 SaaS founders", days: 4, stage: "connected" },
  { id: "p9", name: "Owen Liu", initials: "OL", company: "Arc", campaign: "VC intros", days: 7, stage: "connected" },
  { id: "p10", name: "Maya Singh", initials: "MS", company: "Figma", campaign: "Outbound MKT", days: 3, stage: "in_sequence" },
  { id: "p11", name: "Ben Hartley", initials: "BH", company: "Stripe", campaign: "Q1 SaaS founders", days: 8, stage: "in_sequence" },
  { id: "p12", name: "Noor Ahmed", initials: "NA", company: "Plaid", campaign: "VC intros", days: 5, stage: "in_sequence" },
  { id: "p13", name: "Carla Reyes", initials: "CR", company: "Webflow", campaign: "Outbound MKT", days: 2, stage: "replied" },
  { id: "p14", name: "Liam Becker", initials: "LB", company: "Mercury", campaign: "Q1 SaaS founders", days: 1, stage: "replied" },
  { id: "p15", name: "Yuki Tanaka", initials: "YT", company: "Sequoia", campaign: "VC intros", days: 4, stage: "meeting" },
  { id: "p16", name: "Ravi Krishnan", initials: "RK", company: "a16z", campaign: "VC intros", days: 6, stage: "meeting" },
  { id: "p17", name: "Sofia Marín", initials: "SM", company: "Y Combinator", campaign: "VC intros", days: 3, stage: "won" },
  { id: "p18", name: "Adrian Voss", initials: "AV", company: "Index Ventures", campaign: "VC intros", days: 9, stage: "won" },
  { id: "p19", name: "Iris Park", initials: "IP", company: "Bessemer", campaign: "VC intros", days: 14, stage: "lost" },
  { id: "p20", name: "Hugo Martín", initials: "HM", company: "Accel", campaign: "VC intros", days: 18, stage: "lost" },
];

type Deal = { id: string; name: string; contact: string; initials: string; value: number; closeDate: string; probability: number; stage: string };

export const dealStages = [
  { key: "prospect", label: "Prospect" },
  { key: "qualified", label: "Qualified" },
  { key: "proposal", label: "Proposal Sent" },
  { key: "negotiation", label: "Negotiation" },
  { key: "won", label: "Won" },
  { key: "lost", label: "Lost" },
] as const;

export const deals: Deal[] = [
  { id: "d1", name: "Linear — annual Pro", contact: "Sarah Chen", initials: "SC", value: 12000, closeDate: "Jul 14", probability: 30, stage: "prospect" },
  { id: "d2", name: "Notion — workspace seats", contact: "Priya Patel", initials: "PP", value: 8000, closeDate: "Jul 22", probability: 25, stage: "prospect" },
  { id: "d3", name: "Raycast — pilot", contact: "Elena Rodriguez", initials: "ER", value: 4000, closeDate: "Aug 02", probability: 20, stage: "prospect" },
  { id: "d4", name: "Loom — annual Agency", contact: "Marcus Webb", initials: "MW", value: 32000, closeDate: "Jul 09", probability: 55, stage: "qualified" },
  { id: "d5", name: "Pitch — team plan", contact: "James O'Connor", initials: "JO", value: 18000, closeDate: "Jul 18", probability: 50, stage: "qualified" },
  { id: "d6", name: "Vercel — pilot expansion", contact: "Aisha Khan", initials: "AK", value: 17000, closeDate: "Aug 11", probability: 45, stage: "qualified" },
  { id: "d7", name: "Loom — proposal v2", contact: "Marcus Webb", initials: "MW", value: 8500, closeDate: "Jul 03", probability: 70, stage: "proposal" },
  { id: "d8", name: "Figma — agency tier", contact: "Maya Singh", initials: "MS", value: 14000, closeDate: "Jul 12", probability: 65, stage: "proposal" },
  { id: "d9", name: "Cron — pilot", contact: "Daniel Park", initials: "DP", value: 8500, closeDate: "Jul 28", probability: 60, stage: "proposal" },
  { id: "d10", name: "Sequoia portfolio enablement", contact: "Yuki Tanaka", initials: "YT", value: 12000, closeDate: "Jul 05", probability: 80, stage: "negotiation" },
  { id: "d11", name: "a16z portfolio rollout", contact: "Ravi Krishnan", initials: "RK", value: 6000, closeDate: "Jul 17", probability: 75, stage: "negotiation" },
  { id: "d12", name: "Y Combinator — batch deal", contact: "Sofia Marín", initials: "SM", value: 28000, closeDate: "Jun 28", probability: 100, stage: "won" },
  { id: "d13", name: "Index Ventures expansion", contact: "Adrian Voss", initials: "AV", value: 24000, closeDate: "Jun 30", probability: 100, stage: "won" },
  { id: "d14", name: "Bessemer — pilot", contact: "Iris Park", initials: "IP", value: 8000, closeDate: "Jun 20", probability: 0, stage: "lost" },
];

export type Conversation = {
  id: string;
  name: string;
  initials: string;
  company: string;
  channel: "linkedin" | "email";
  snippet: string;
  time: string;
  unread: boolean;
};

export const conversations: Conversation[] = [
  { id: "cv1", name: "Sarah Chen", initials: "SC", company: "Linear", channel: "linkedin", snippet: "Yeah, would love to learn more. Got a deck I can look at?", time: "2m", unread: true },
  { id: "cv2", name: "Marcus Webb", initials: "MW", company: "Loom", channel: "email", snippet: "Pricing looks reasonable. Can we get on a 15-min call Thursday?", time: "1h", unread: true },
  { id: "cv3", name: "Priya Patel", initials: "PP", company: "Notion", channel: "linkedin", snippet: "Thanks for connecting! Curious how this compares to our current stack.", time: "3h", unread: true },
  { id: "cv4", name: "James O'Connor", initials: "JO", company: "Pitch", channel: "email", snippet: "Out of office until Monday — will reply then.", time: "Yesterday", unread: false },
  { id: "cv5", name: "Aisha Khan", initials: "AK", company: "Vercel", channel: "linkedin", snippet: "Not the right fit for us right now, but check back in Q3.", time: "Yesterday", unread: false },
  { id: "cv6", name: "Elena Rodriguez", initials: "ER", company: "Raycast", channel: "email", snippet: "Looping in our head of growth to take a closer look.", time: "2d", unread: false },
  { id: "cv7", name: "Tomás Silva", initials: "TS", company: "Linear", channel: "linkedin", snippet: "Love the hook in your last post. Sending over a quick intro.", time: "3d", unread: false },
  { id: "cv8", name: "Daniel Park", initials: "DP", company: "Cron", channel: "email", snippet: "Got the proposal — reviewing internally this week.", time: "4d", unread: false },
];

export const thread = [
  { id: "m1", from: "them", text: "Hey Alex — saw your post on cold outreach. Really resonated.", time: "Mon 10:42am" },
  { id: "m2", from: "me", text: "Thanks Sarah! Curious — what part stuck with you?", time: "Mon 11:05am" },
  { id: "m3", from: "them", text: "The bit about deliverability. We've been burning sender reputation lately.", time: "Mon 11:18am" },
  { id: "m4", from: "me", text: "That's exactly the problem we solve. Want me to send a quick Loom on how the warmup works?", time: "Mon 11:22am" },
  { id: "m5", from: "them", text: "Please do. And pricing if you have it handy.", time: "Mon 11:40am" },
  { id: "m6", from: "them", text: "Yeah, would love to learn more. Got a deck I can look at?", time: "Just now" },
];

export type Task = {
  id: string;
  title: string;
  contact: string;
  initials: string;
  type: "auto" | "manual";
  due: string;
  status: "overdue" | "today" | "upcoming" | "done";
};

export const tasks: Task[] = [
  { id: "t1", title: "Reply detected from Sarah Chen — follow up", contact: "Sarah Chen", initials: "SC", type: "auto", due: "Overdue · 2d", status: "overdue" },
  { id: "t2", title: "Manual step: personalize message to Marcus Webb", contact: "Marcus Webb", initials: "MW", type: "manual", due: "Overdue · 1d", status: "overdue" },
  { id: "t3", title: "Send pricing deck to Priya Patel", contact: "Priya Patel", initials: "PP", type: "manual", due: "Today, 4:00pm", status: "today" },
  { id: "t4", title: "Reply detected from James O'Connor — follow up", contact: "James O'Connor", initials: "JO", type: "auto", due: "Today, 5:30pm", status: "today" },
  { id: "t5", title: "Manual step: book intro call with Elena", contact: "Elena Rodriguez", initials: "ER", type: "manual", due: "Tomorrow", status: "upcoming" },
  { id: "t6", title: "Re-engage Daniel Park after 3 days", contact: "Daniel Park", initials: "DP", type: "auto", due: "Fri, Jun 27", status: "upcoming" },
];

export const timelineEvents: { id: string; icon: LucideIcon; text: string; time: string }[] = [
  { id: "te1", icon: MessageSquare, text: "Reply detected on 'Q1 SaaS founders' — sentiment positive", time: "2h ago" },
  { id: "te2", icon: Send, text: "Campaign step 3 sent: 'Quick question about deliverability'", time: "Yesterday" },
  { id: "te3", icon: FileText, text: "Deal 'Linear — annual Pro' created · $12,000", time: "2d ago" },
  { id: "te4", icon: CheckCircle2, text: "Note added by Alex: 'Sarah is the budget owner.'", time: "3d ago" },
  { id: "te5", icon: UserPlus, text: "Connection request accepted on LinkedIn", time: "5d ago" },
  { id: "te6", icon: Eye, text: "Profile visited as part of campaign warm-up", time: "6d ago" },
];

export const scheduledPosts = [
  { id: "sp1", date: 3, status: "scheduled", account: "Alex Rivera", content: "Most LinkedIn advice is recycled. Here's what actually moved the needle for us in 2026." },
  { id: "sp2", date: 5, status: "draft", account: "Alex Rivera", content: "Cold outreach is dead. Warm outreach scales. Here's the difference in 3 lines." },
  { id: "sp3", date: 7, status: "published", account: "Alex Rivera", content: "We tripled our reply rate by changing one line in our opener. Here's the line." },
  { id: "sp4", date: 9, status: "scheduled", account: "Alex Rivera", content: "If I had to start over on LinkedIn tomorrow, here's exactly what I'd do in 30 days." },
  { id: "sp5", date: 11, status: "scheduled", account: "Alex Rivera", content: "Stop optimizing your bio. Start optimizing your first 3 lines." },
  { id: "sp6", date: 13, status: "published", account: "Alex Rivera", content: "Your audience doesn't want polish. They want pattern recognition." },
  { id: "sp7", date: 14, status: "draft", account: "Alex Rivera", content: "The 5-line hook that 10x'd my reach (steal it)." },
  { id: "sp8", date: 17, status: "scheduled", account: "Alex Rivera", content: "How we scaled outbound to 200 inboxes without burning deliverability." },
  { id: "sp9", date: 19, status: "failed", account: "Alex Rivera", content: "I rewrote my profile in 12 minutes. Here's what changed in the numbers." },
  { id: "sp10", date: 22, status: "scheduled", account: "Alex Rivera", content: "If your reply rate is below 8%, it's not your audience. It's your opener." },
  { id: "sp11", date: 25, status: "draft", account: "Alex Rivera", content: "5 contrarian opinions about LinkedIn that I'll defend with my career." },
  { id: "sp12", date: 28, status: "scheduled", account: "Alex Rivera", content: "We analyzed 1,000 viral posts. The pattern is uncomfortable but real." },
];

export const postAnalytics = [
  { id: "pa1", preview: "The 5-line LinkedIn hook that 10x'd my reach", date: "Jun 18", impressions: 12840, reactions: 482, comments: 64, reposts: 38, er: 4.6, outlier: true },
  { id: "pa2", preview: "Why most founders burn out at $1M ARR", date: "Jun 15", impressions: 8420, reactions: 310, comments: 41, reposts: 19, er: 4.4, outlier: true },
  { id: "pa3", preview: "I rewrote my profile in 12 minutes — here's what changed", date: "Jun 13", impressions: 5210, reactions: 184, comments: 22, reposts: 8, er: 4.1, outlier: false },
  { id: "pa4", preview: "Cold outreach is dead. Warm outreach scales.", date: "Jun 10", impressions: 4820, reactions: 142, comments: 18, reposts: 6, er: 3.5, outlier: false },
  { id: "pa5", preview: "30 hooks I steal from top creators every week", date: "Jun 08", impressions: 3920, reactions: 121, comments: 14, reposts: 4, er: 3.6, outlier: false },
  { id: "pa6", preview: "If I had to start over in B2B SaaS today", date: "Jun 05", impressions: 2810, reactions: 96, comments: 10, reposts: 3, er: 3.9, outlier: false },
  { id: "pa7", preview: "5 contrarian opinions about LinkedIn", date: "Jun 02", impressions: 2120, reactions: 72, comments: 9, reposts: 2, er: 3.9, outlier: false },
  { id: "pa8", preview: "We analyzed 1,000 viral posts — the pattern", date: "May 30", impressions: 1820, reactions: 58, comments: 6, reposts: 2, er: 3.6, outlier: false },
];

export const webhooks = [
  { id: "wh1", url: "https://hooks.zapier.com/hooks/catch/4821092/q3kdf21", events: ["reply.detected", "deal.stage_changed"], active: true, lastFired: "2 hours ago" },
  { id: "wh2", url: "https://api.notion.com/integrations/reachvo/in/abcd1234", events: ["contact.created", "task.created"], active: false, lastFired: "3 days ago" },
];

export const supportedEvents = [
  "reply.detected",
  "deal.stage_changed",
  "campaign.completed",
  "contact.created",
  "bounce.detected",
  "task.created",
  "post.published",
  "post.failed",
];
