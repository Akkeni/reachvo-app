import { z } from 'zod';

export const RecipientSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  linkedin: z.string().nullable(),
  channel: z.enum(['Email', 'LinkedIn', 'Multi-channel']),
  step: z.string(),
  status: z.string(),
  opens: z.number().int(),
  clicks: z.number().int(),
  replies: z.number().int(),
  bounce: z.object({ type: z.string(), reason: z.string() }).nullable(),
  unsubscribed: z.boolean(),
  error: z.string().nullable(),
  scheduledAt: z.string().nullable()
});

export const ActivitySchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  prospect: z.string(),
  step: z.string(),
  action: z.string(),
  channel: z.string(),
  status: z.enum(['success', 'pending', 'failed']),
  error: z.string().nullable(),
  scheduledAt: z.string().nullable()
});

export const InsightsFunnelSchema = z.object({
  step: z.string(),
  sent: z.number().int(),
  replied: z.number().int(),
  rate: z.number(),
  drop: z.number().optional(),
  tone: z.string(),
  best: z.boolean().optional()
});

export const InsightsPerStepSchema = z.object({
  step: z.string(),
  type: z.string(),
  sent: z.number().int(),
  opened: z.number().int(),
  replied: z.number().int(),
  bounce: z.number().int(),
  replyRate: z.number()
});

export const InsightsSchema = z.object({
  funnel: z.array(InsightsFunnelSchema),
  perStep: z.array(InsightsPerStepSchema),
  channels: z.object({
    linkedin: z.object({ sent: z.number().int(), replyRate: z.number(), bounceRate: z.number() }),
    email: z.object({ sent: z.number().int(), replyRate: z.number(), bounceRate: z.number() })
  }),
  sentiment: z.object({ positive: z.number().int(), neutral: z.number().int(), negative: z.number().int() }),
  heatmap: z.object({
    values: z.array(z.array(z.number().int())),
    bestDay: z.number().int(),
    bestSlot: z.number().int()
  }),
  trend7: z.array(z.object({ day: z.string(), replies: z.number().int(), bounces: z.number().int() })),
  trend14: z.array(z.object({ day: z.string(), replies: z.number().int(), bounces: z.number().int() })),
  trend30: z.array(z.object({ day: z.string(), replies: z.number().int(), bounces: z.number().int() }))
});

export const CampaignDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  channel: z.string(),
  folder: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  performance: z.object({
    enrolled: z.number().int(),
    dispatched: z.number().int(),
    emailsSent: z.number().int(),
    linkedinActions: z.number().int(),
    opens: z.number().int(),
    openRate: z.number(),
    clicks: z.number().int(),
    ctr: z.number(),
    ctor: z.number(),
    replies: z.number().int(),
    replyRate: z.number(),
    bounces: z.number().int(),
    bounceRate: z.number(),
    failed: z.number().int(),
    unsubscribed: z.number().int(),
    inQueue: z.number().int(),
    nextSendAt: z.string().nullable()
  }),
  email: z.object({
    sent: z.number().int(),
    opens: z.number().int(),
    openRate: z.number(),
    clicks: z.number().int(),
    ctr: z.number(),
    ctor: z.number(),
    replies: z.number().int(),
    replyRate: z.number(),
    hardBounces: z.number().int(),
    softBounces: z.number().int(),
    failed: z.number().int()
  }).optional(),
  linkedin: z.object({
    invitesSent: z.number().int(),
    invitesAccepted: z.number().int(),
    acceptanceRate: z.number(),
    messagesSent: z.number().int(),
    replies: z.number().int(),
    profileVisits: z.number().int(),
    follows: z.number().int(),
    failed: z.number().int()
  }).optional(),
  progress: z.array(z.object({ stage: z.string(), count: z.number().int(), pct: z.number() })),
  recipients: z.object({ items: z.array(RecipientSchema), total: z.number().int(), page: z.number().int(), limit: z.number().int() }),
  activity: z.object({ items: z.array(ActivitySchema), total: z.number().int(), page: z.number().int(), limit: z.number().int() }),
  insights: InsightsSchema.optional()
});
