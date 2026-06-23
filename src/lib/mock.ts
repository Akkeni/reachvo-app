export const growthSeries = Array.from({ length: 30 }, (_, i) => ({
  day: `D${i + 1}`,
  followers: 12400 + Math.round(i * 38 + Math.sin(i / 3) * 60),
  impressions: 3200 + Math.round(i * 95 + Math.cos(i / 2) * 400),
  engagement: 180 + Math.round(i * 6 + Math.sin(i / 4) * 30),
}));

export const topPosts = [
  { id: "p1", title: "The 5-line LinkedIn hook that 10x'd my reach", impressions: 184230, likes: 4820, comments: 612, shares: 188 },
  { id: "p2", title: "Why most founders burn out at $1M ARR", impressions: 142180, likes: 3940, comments: 502, shares: 121 },
  { id: "p3", title: "I rewrote my profile in 12 minutes. Here's what changed.", impressions: 98420, likes: 2710, comments: 318, shares: 94 },
  { id: "p4", title: "Cold outreach is dead. Warm outreach scales.", impressions: 81210, likes: 2120, comments: 271, shares: 76 },
  { id: "p5", title: "30 hooks I steal from top creators every week", impressions: 64320, likes: 1820, comments: 199, shares: 58 },
];

export const viralPosts = [
  { id: "v1", author: "Justin Welsh", role: "Solopreneur", avatar: "JW", topic: "Solopreneurship", hook: "I made $4.4M as a solopreneur. Here are 9 lessons I wish I knew earlier:", impressions: 1842300, likes: 48230, comments: 3120, shares: 1880, postedAt: "2d ago", industry: "Creator" },
  { id: "v2", author: "Sahil Bloom", role: "Writer", avatar: "SB", topic: "Wealth", hook: "5 types of wealth nobody talks about (and how to build each):", impressions: 1242800, likes: 39280, comments: 2410, shares: 1521, postedAt: "1d ago", industry: "Personal growth" },
  { id: "v3", author: "April Dunford", role: "Positioning expert", avatar: "AD", topic: "B2B Marketing", hook: "Your product isn't selling. It's almost never the product. It's your positioning.", impressions: 924100, likes: 27180, comments: 1810, shares: 942, postedAt: "3d ago", industry: "B2B SaaS" },
  { id: "v4", author: "Lara Acosta", role: "Personal brand strategist", avatar: "LA", topic: "Personal Brand", hook: "I went from 0 to 180k followers in 18 months. Without dancing. Here's the playbook:", impressions: 812400, likes: 22810, comments: 1620, shares: 812, postedAt: "5h ago", industry: "Creator" },
  { id: "v5", author: "Chris Donnelly", role: "Founder, Lottie", avatar: "CD", topic: "Leadership", hook: "I fired my highest performer last week. Here's why it was the right call.", impressions: 731200, likes: 20140, comments: 1812, shares: 612, postedAt: "8h ago", industry: "Leadership" },
  { id: "v6", author: "Amanda Goetz", role: "Founder, House of Wise", avatar: "AG", topic: "Founders", hook: "I scaled, sold, and started again. 11 lessons from rebuilding:", impressions: 612400, likes: 18420, comments: 1421, shares: 482, postedAt: "1d ago", industry: "Founder" },
  { id: "v7", author: "Daniel Murray", role: "The Marketing Millennials", avatar: "DM", topic: "Marketing", hook: "Marketing in 2026 isn't about reach. It's about resonance.", impressions: 542100, likes: 14820, comments: 1120, shares: 412, postedAt: "2d ago", industry: "Marketing" },
  { id: "v8", author: "Dickie Bush", role: "Writer, Ship 30", avatar: "DB", topic: "Writing", hook: "The 12-word writing framework I use to never run out of ideas:", impressions: 482300, likes: 13420, comments: 982, shares: 372, postedAt: "3d ago", industry: "Creator" },
];

export const trendingTopics = [
  { topic: "Solopreneurship", posts: 4820, growth: 38 },
  { topic: "AI for founders", posts: 3920, growth: 62 },
  { topic: "B2B positioning", posts: 2810, growth: 24 },
  { topic: "Cold outreach", posts: 2120, growth: 18 },
  { topic: "Email deliverability", posts: 1820, growth: 45 },
  { topic: "Personal brand", posts: 1620, growth: 12 },
  { topic: "Creator economy", posts: 1420, growth: -4 },
  { topic: "Bootstrapped SaaS", posts: 1280, growth: 28 },
];

export const hooks = [
  { id: "h1", text: "I made $X doing Y. Here are the 7 lessons I wish I knew earlier:", category: "Story", saved: true },
  { id: "h2", text: "Stop doing X. Start doing Y. Here's why:", category: "Contrarian", saved: false },
  { id: "h3", text: "The 1 thing nobody tells you about [topic]:", category: "Curiosity", saved: true },
  { id: "h4", text: "I analyzed 100 [things]. Here's what the top 1% do differently:", category: "Data", saved: false },
  { id: "h5", text: "[Big name] does X. Here's why it works (and how to copy it):", category: "Authority", saved: false },
  { id: "h6", text: "If I had to start over in [niche], here's exactly what I'd do:", category: "Story", saved: true },
  { id: "h7", text: "Most people get [topic] wrong. The 3 mistakes to avoid:", category: "Contrarian", saved: false },
  { id: "h8", text: "I spent 100 hours studying [topic] so you don't have to. The takeaways:", category: "Authority", saved: false },
];

export const drafts = [
  { id: "d1", title: "Why most LinkedIn advice is wrong", updatedAt: "2h ago", status: "Draft", words: 184 },
  { id: "d2", title: "The cold email opener that gets 38% replies", updatedAt: "Yesterday", status: "Scheduled", words: 212 },
  { id: "d3", title: "9 hooks I'm testing this week", updatedAt: "3d ago", status: "Draft", words: 96 },
  { id: "d4", title: "How we hit 12% reply rate on outbound", updatedAt: "5d ago", status: "Published", words: 318 },
];

export const competitors = [
  { id: "c1", name: "Justin Welsh", followers: 612000, growth: 4.2, posts: 28, engagement: 5.8 },
  { id: "c2", name: "Sahil Bloom", followers: 482000, growth: 3.8, posts: 24, engagement: 4.9 },
  { id: "c3", name: "April Dunford", followers: 184000, growth: 1.9, posts: 12, engagement: 6.4 },
  { id: "c4", name: "Lara Acosta", followers: 218000, growth: 5.6, posts: 32, engagement: 7.1 },
  { id: "c5", name: "Chris Donnelly", followers: 1280000, growth: 2.1, posts: 18, engagement: 3.2 },
];

export const campaigns = [
  { id: "cam1", name: "Q1 SaaS founders — connect + value", channel: "LinkedIn", status: "Active", sent: 1248, replied: 184, replyRate: 14.7, prospects: 2400 },
  { id: "cam2", name: "Cold outbound — marketing leaders", channel: "Email", status: "Active", sent: 4820, replied: 412, replyRate: 8.5, prospects: 6000 },
  { id: "cam3", name: "Re-engagement — trial users", channel: "Email", status: "Paused", sent: 1820, replied: 142, replyRate: 7.8, prospects: 2200 },
  { id: "cam4", name: "Agency owners — webinar invite", channel: "LinkedIn", status: "Draft", sent: 0, replied: 0, replyRate: 0, prospects: 1820 },
  { id: "cam5", name: "VC partners — intro sequence", channel: "Email", status: "Active", sent: 612, replied: 94, replyRate: 15.4, prospects: 820 },
];

export const prospects = [
  { id: "pr1", name: "Sarah Chen", title: "VP Marketing", company: "Linear", status: "Replied", lastTouch: "2h ago" },
  { id: "pr2", name: "Marcus Webb", title: "Founder & CEO", company: "Loom", status: "Connected", lastTouch: "5h ago" },
  { id: "pr3", name: "Priya Patel", title: "Head of Growth", company: "Notion", status: "Pending", lastTouch: "1d ago" },
  { id: "pr4", name: "James O'Connor", title: "Director of Sales", company: "Pitch", status: "Replied", lastTouch: "1d ago" },
  { id: "pr5", name: "Aisha Khan", title: "VP Sales", company: "Vercel", status: "Connected", lastTouch: "2d ago" },
  { id: "pr6", name: "Daniel Park", title: "Founder", company: "Cron", status: "No reply", lastTouch: "3d ago" },
];

export const warmupInboxes = [
  { id: "w1", email: "alex@reachvo.com", score: 94, sent: 28, received: 31, spam: 0, status: "Excellent" },
  { id: "w2", email: "sales@reachvo.com", score: 82, sent: 24, received: 26, spam: 1, status: "Good" },
  { id: "w3", email: "hello@reachvo.com", score: 68, sent: 18, received: 19, spam: 3, status: "Warming" },
  { id: "w4", email: "team@reachvo.com", score: 41, sent: 12, received: 8, spam: 5, status: "Needs attention" },
];

export const deliverabilitySeries = Array.from({ length: 14 }, (_, i) => ({
  day: `D${i + 1}`,
  inbox: 78 + Math.round(Math.sin(i / 2) * 8 + i * 0.6),
  promotions: 14 + Math.round(Math.cos(i / 3) * 4),
  spam: 6 - Math.round(Math.sin(i / 2) * 2),
}));

export const activity = [
  { id: "a1", icon: "post", text: "Your post 'The 5-line LinkedIn hook' hit 184k impressions", time: "12m ago" },
  { id: "a2", icon: "reply", text: "Sarah Chen replied to your campaign 'Q1 SaaS founders'", time: "2h ago" },
  { id: "a3", icon: "growth", text: "+184 followers in the last 24 hours (+1.4%)", time: "5h ago" },
  { id: "w4", icon: "warmup", text: "Inbox alex@reachvo.com reached 94 deliverability score", time: "8h ago" },
  { id: "a5", icon: "ai", text: "AI generated 12 new hook variations for 'Cold outreach'", time: "Yesterday" },
  { id: "a6", icon: "campaign", text: "Campaign 'VC partners' launched — 820 prospects enrolled", time: "Yesterday" },
];

export const recommendations = [
  { id: "r1", title: "Post between 7–9am EST", detail: "Your audience is 38% more active in this window. Schedule 3 posts there this week.", impact: "+24% reach" },
  { id: "r2", title: "Test contrarian hooks", detail: "Contrarian hooks have 2.1× engagement vs your average. Try 5 this week.", impact: "+38% engagement" },
  { id: "r3", title: "Warm up team@reachvo.com", detail: "Deliverability dropped to 41. Enable aggressive warmup for 14 days.", impact: "Recover inbox placement" },
  { id: "r4", title: "Re-engage 412 stale connections", detail: "Send a soft value DM to connections who haven't engaged in 60+ days.", impact: "+12% reply rate" },
];

export const integrations = [
  { id: "linkedin", name: "LinkedIn", desc: "Sync profile, posts, analytics, and run outreach.", status: "Connected" },
  { id: "gmail", name: "Gmail", desc: "Send email campaigns and warm up your inbox.", status: "Connected" },
  { id: "outlook", name: "Outlook", desc: "Connect Microsoft 365 inboxes for outreach + warmup.", status: "Available" },
  { id: "stripe", name: "Stripe", desc: "Subscription billing and invoices.", status: "Connected" },
  { id: "openai", name: "OpenAI", desc: "Power the AI Content Assistant with your own key.", status: "Available" },
  { id: "zapier", name: "Zapier", desc: "Connect Reachvo to 5,000+ tools.", status: "Coming soon" },
  { id: "slack", name: "Slack", desc: "Get notified about replies and milestones.", status: "Coming soon" },
  { id: "hubspot", name: "HubSpot", desc: "Two-way sync prospects and replies.", status: "Coming soon" },
];

export const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Try Reachvo without a credit card",
    features: [
      "1 LinkedIn account",
      "20 AI generations / month",
      "Viral Finder (limited)",
      "Basic analytics",
      "Community support",
    ],
    cta: "Start free",
    highlighted: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: 49,
    tagline: "For creators, founders & solo operators",
    features: [
      "1 LinkedIn + 2 inboxes",
      "Unlimited AI generations",
      "Full Viral Finder + saved library",
      "LinkedIn + Email campaigns (5 active)",
      "Email warmup (2 inboxes)",
      "Advanced analytics & exports",
      "Priority support",
    ],
    cta: "Start 7-day trial",
    highlighted: true,
  },
  {
    id: "agency",
    name: "Agency",
    price: 149,
    tagline: "For teams, agencies & power users",
    features: [
      "5 LinkedIn + 10 inboxes",
      "Unlimited AI + custom voice models",
      "Unlimited campaigns",
      "Unlimited warmup",
      "Workspace roles & seats",
      "White-label reports",
      "Dedicated success manager",
    ],
    cta: "Book a demo",
    highlighted: false,
  },
];

export const invoices = [
  { id: "inv-184", date: "Jun 1, 2026", amount: "$49.00", status: "Paid" },
  { id: "inv-176", date: "May 1, 2026", amount: "$49.00", status: "Paid" },
  { id: "inv-168", date: "Apr 1, 2026", amount: "$49.00", status: "Paid" },
  { id: "inv-160", date: "Mar 1, 2026", amount: "$49.00", status: "Paid" },
];

export const members = [
  { id: "m1", name: "Alex Rivera", email: "alex@reachvo.com", role: "Owner", initials: "AR" },
  { id: "m2", name: "Jordan Kim", email: "jordan@reachvo.com", role: "Member", initials: "JK" },
  { id: "m3", name: "Sam Patel", email: "sam@reachvo.com", role: "Member", initials: "SP" },
];

export const blogPosts = [
  { id: "b1", title: "The new LinkedIn algorithm: what's changed in 2026", excerpt: "We analyzed 50,000 posts to find the patterns that work today.", category: "LinkedIn", readTime: "8 min" },
  { id: "b2", title: "Cold email isn't dead — your copy is", excerpt: "Why personalization at scale is the only outreach that still works.", category: "Outreach", readTime: "6 min" },
  { id: "b3", title: "Email warmup, explained without jargon", excerpt: "What deliverability actually means and how to fix it in 14 days.", category: "Deliverability", readTime: "5 min" },
  { id: "b4", title: "10 LinkedIn hooks that consistently go viral", excerpt: "Pulled from the top 1% of posts across 30 industries.", category: "Content", readTime: "7 min" },
  { id: "b5", title: "How agencies are scaling outbound with AI in 2026", excerpt: "Inside the workflow agencies use to run 200 campaigns at once.", category: "Agencies", readTime: "9 min" },
  { id: "b6", title: "Building a personal brand in 30 minutes a day", excerpt: "The minimum-effective routine top creators actually follow.", category: "Personal brand", readTime: "6 min" },
];