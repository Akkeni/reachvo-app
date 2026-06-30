import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CampaignModel } from '@/backend/models/campaign.model';
import { getRedisConnection } from '@/lib/queue/redis';

const CreateCampaignSchema = z.object({
  name: z.string().min(1).max(150),
  folderId: z.string().cuid().nullable().optional(),
  newFolderName: z.string().max(100).optional(),
  tags: z.array(z.object({
    id: z.string().cuid().optional(),
    name: z.string().min(1).max(50)
  })).optional()
});

const SaveStepsSchema = z.object({
  steps: z.array(z.object({
    id: z.string().optional(),
    tempId: z.string().optional(),
    step_type_id: z.string().min(1),
    delay_time: z.number().int().nonnegative().optional(),
    delay_unit: z.string().optional(),
    config_data: z.any().optional(),
    branch: z.string().optional(),
    parent_step_id: z.string().optional()
  }))
});

const AssignContactsSchema = z.object({
  contact_ids: z.array(z.string().cuid()).optional(),
  list_ids: z.array(z.string().cuid()).optional(),
  contacts: z.array(z.object({
    name: z.string(),
    email: z.string().email().optional().nullable(),
    company: z.string().optional().nullable(),
    title: z.string().optional().nullable()
  })).optional()
});

const ScheduleCampaignSchema = z.object({
  mode: z.enum(['now', 'later']),
  date: z.string().optional(),
  timezone: z.string().optional(),
  schedule_id: z.string().cuid().nullable().optional()
});

const CreateScheduleSchema = z.object({
  name: z.string().min(1).max(100),
  timezone: z.string().default('UTC'),
  workingDays: z.array(z.number().int().min(0).max(6)),
  startTime: z.string().default('09:00:00'),
  endTime: z.string().default('17:00:00'),
  sendInterval: z.number().int().positive().default(20),
  isDefault: z.boolean().default(false)
});

const UpdateScheduleSchema = CreateScheduleSchema.partial();

export class CampaignController {
  static async getCampaignStepTypes() {
    try {
      const types = await CampaignModel.getCampaignStepTypes();
      return NextResponse.json({ success: true, data: types });
    } catch (error: any) {
      console.error("Error fetching step types:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch step types" }, { status: 500 });
    }
  }

  static async getCampaignFolders(workspaceId: string, userId: string) {
    try {
      const folders = await CampaignModel.getFolders(workspaceId, userId);
      return NextResponse.json({ success: true, data: folders });
    } catch (error: any) {
      console.error("Error fetching folders:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch folders" }, { status: 500 });
    }
  }

  static async getCampaignTags(workspaceId: string, userId: string) {
    try {
      const tags = await CampaignModel.getTags(workspaceId, userId);
      return NextResponse.json({ success: true, data: tags });
    } catch (error: any) {
      console.error("Error fetching tags:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch tags" }, { status: 500 });
    }
  }

  static async createCampaign(workspaceId: string, userId: string, payload: unknown) {
    const parsed = CreateCampaignSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      let folderId = parsed.data.folderId;
      if (!folderId && parsed.data.newFolderName) {
        const folder = await CampaignModel.createFolder({
          workspaceId,
          userId,
          name: parsed.data.newFolderName
        });
        folderId = folder.id;
      }

      const campaign = await CampaignModel.createCampaign({
        workspaceId,
        userId,
        name: parsed.data.name,
        folderId: folderId || null
      });

      if (parsed.data.tags && parsed.data.tags.length > 0) {
        for (const tagInput of parsed.data.tags) {
          let tagId = tagInput.id;
          if (!tagId) {
            const created = await CampaignModel.createTag({
              workspaceId,
              userId,
              name: tagInput.name
            });
            tagId = created.id;
          }
          if (tagId) {
            await CampaignModel.mapTagToCampaign(campaign.id, tagId, workspaceId);
          }
        }
      }

      return NextResponse.json({ success: true, data: campaign }, { status: 201 });
    } catch (error: any) {
      console.error("Error creating campaign:", error);
      return NextResponse.json({ success: false, error: "Failed to create campaign" }, { status: 500 });
    }
  }

  static async getCampaigns(workspaceId: string, userId: string) {
    try {
      const campaigns = await CampaignModel.getCampaigns(workspaceId, userId);
      return NextResponse.json({ success: true, data: campaigns });
    } catch (error: any) {
      console.error("Error fetching campaigns:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch campaigns" }, { status: 500 });
    }
  }

  static async saveCampaignSteps(workspaceId: string, campaignId: string, payload: unknown) {
    const parsed = SaveStepsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid sequence steps data' }, { status: 400 });
    }

    try {
      const stepsWithResolvedIds = await Promise.all(
        parsed.data.steps.map(async (step) => ({
          ...step,
          step_type_id: await CampaignModel.resolveStepTypeId(step.step_type_id)
        }))
      );

      const result = await CampaignModel.saveCampaignSteps(campaignId, stepsWithResolvedIds, workspaceId);
      
      try {
        await CampaignModel.resumeCompletedCampaignContacts(campaignId, workspaceId);
      } catch (resumeError) {
        console.error("Error resuming campaign contacts:", resumeError);
      }

      return NextResponse.json({ success: true, idMap: result.idMap });
    } catch (error: any) {
      console.error("Error saving sequence:", error);
      return NextResponse.json({ success: false, error: error.message || "Failed to save sequence" }, { status: 500 });
    }
  }

  static async getCampaignStepsForBuilder(workspaceId: string, campaignId: string) {
    try {
      const steps = await CampaignModel.getCampaignSteps(campaignId, workspaceId);
      const formatted = steps.map((step, index) => {
        const config_data = (step.configData as any) || {};
        return {
          ...step,
          tempId: `step_${step.id}_${index}`,
          config_data,
          icon_color: ['sms', 'call', 'task'].includes(step.stepType.typeName) ? 'error' : ['email', 'whatsapp'].includes(step.stepType.typeName) ? 'success' : 'info',
          is_manual: step.stepType.category === 'Manual execution'
        };
      });

      return NextResponse.json({ success: true, data: formatted });
    } catch (error: any) {
      console.error("Error fetching steps:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch steps" }, { status: 500 });
    }
  }

  static async assignContactsToCampaign(workspaceId: string, campaignId: string, payload: unknown) {
    const parsed = AssignContactsSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      let contactIds = parsed.data.contact_ids || [];
      
      // Auto-create raw contact records if passed
      if (parsed.data.contacts && parsed.data.contacts.length > 0) {
        const createdIds = await CampaignModel.bulkCreateContacts(
          workspaceId,
          parsed.data.contacts
        );
        contactIds = [...contactIds, ...createdIds];
      }

      await CampaignModel.assignContactsToCampaign(campaignId, contactIds, workspaceId);
      return NextResponse.json({ success: true, message: "Contacts assigned successfully" });
    } catch (error: any) {
      console.error("Error assigning contacts:", error);
      return NextResponse.json({ success: false, error: "Failed to assign contacts" }, { status: 500 });
    }
  }

  static async removeContactsFromCampaign(workspaceId: string, campaignId: string, payload: unknown) {
    const parsed = z.object({ contact_ids: z.array(z.string().cuid()) }).safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      await CampaignModel.removeContactsFromCampaign(campaignId, parsed.data.contact_ids, workspaceId);
      return NextResponse.json({ success: true, message: "Contacts removed successfully" });
    } catch (error: any) {
      console.error("Error removing contacts:", error);
      return NextResponse.json({ success: false, error: "Failed to remove contacts" }, { status: 500 });
    }
  }

  static async getGlobalRecentContacts(workspaceId: string, userId: string) {
    try {
      const contacts = await CampaignModel.getGlobalRecentContacts(workspaceId, userId);
      return NextResponse.json({ success: true, data: contacts });
    } catch (error: any) {
      console.error("Error fetching recent contacts:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch recent contacts" }, { status: 500 });
    }
  }

  static async scheduleCampaign(workspaceId: string, campaignId: string, payload: unknown) {
    const parsed = ScheduleCampaignSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const scheduledAt = parsed.data.mode === 'now' ? new Date() : new Date(parsed.data.date || '');
      await CampaignModel.updateCampaign(campaignId, workspaceId, {
        status: 'active',
        scheduledAt,
        timezone: parsed.data.timezone || 'UTC',
        scheduleId: parsed.data.schedule_id || null
      });

      await CampaignModel.resetCampaignContactsStatus(campaignId, workspaceId, 'completed', 'active');
      const initResult = await CampaignModel.initializeProgressForCampaign(campaignId, workspaceId);

      return NextResponse.json({
        success: true,
        message: parsed.data.mode === 'now' ? "Campaign launched" : "Campaign scheduled",
        data: { initialized_contacts: initResult.count }
      });
    } catch (error: any) {
      console.error("Error scheduling campaign:", error);
      return NextResponse.json({ success: false, error: "Failed to schedule campaign" }, { status: 500 });
    }
  }

  static async getCampaignStats(workspaceId: string, campaignId: string) {
    const cacheKey = `campaign:stats:${workspaceId}:${campaignId}`;
    try {
      const redis = getRedisConnection();
      const cached = await redis.get(cacheKey);
      if (cached) {
        return NextResponse.json({ success: true, data: JSON.parse(cached) });
      }
    } catch (redisError) {
      console.warn('[Redis Stats Cache] Failed to read:', redisError);
    }

    try {
      const stats = await CampaignModel.getCampaignStats(campaignId, workspaceId);
      
      try {
        const redis = getRedisConnection();
        await redis.set(cacheKey, JSON.stringify(stats), 'EX', 30); // Cache for 30s
      } catch (redisError) {
        console.warn('[Redis Stats Cache] Failed to write:', redisError);
      }

      return NextResponse.json({ success: true, data: stats });
    } catch (error: any) {
      console.error("Error fetching stats:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch stats" }, { status: 500 });
    }
  }

  static async handleCampaignLiveStats(workspaceId: string, campaignId: string, request: Request) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (data: any) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };

        try {
          const stats = await CampaignModel.getCampaignStats(campaignId, workspaceId);
          sendEvent({ type: 'stats', data: stats });
        } catch (err) {
          console.error('[SSE Live Stats] Initial fetch failed:', err);
        }

        const intervalId = setInterval(async () => {
          try {
            const stats = await CampaignModel.getCampaignStats(campaignId, workspaceId);
            sendEvent({ type: 'stats', data: stats });
          } catch (err) {
            console.error('[SSE Live Stats] Polling stats failed:', err);
          }
        }, 5000);

        request.signal.addEventListener('abort', () => {
          clearInterval(intervalId);
          controller.close();
        });
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  }

  static async updateCampaign(workspaceId: string, campaignId: string, payload: unknown) {
    const parsed = z.object({
      name: z.string().min(1).optional(),
      folderId: z.string().cuid().nullable().optional(),
      isFavorite: z.boolean().optional(),
      status: z.string().optional()
    }).safeParse(payload);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      await CampaignModel.updateCampaign(campaignId, workspaceId, parsed.data);
      return NextResponse.json({ success: true, message: "Campaign updated successfully" });
    } catch (error: any) {
      console.error("Error updating campaign:", error);
      return NextResponse.json({ success: false, error: "Failed to update campaign" }, { status: 500 });
    }
  }

  static async deleteCampaign(workspaceId: string, campaignId: string) {
    try {
      await CampaignModel.deleteCampaign(campaignId, workspaceId);
      return NextResponse.json({ success: true, message: "Campaign deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting campaign:", error);
      return NextResponse.json({ success: false, error: "Failed to delete campaign" }, { status: 500 });
    }
  }

  static async getSchedules(workspaceId: string, userId: string) {
    try {
      const schedules = await CampaignModel.getSchedules(workspaceId, userId);
      return NextResponse.json({ success: true, data: schedules });
    } catch (error: any) {
      console.error("Error fetching schedules:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch schedules" }, { status: 500 });
    }
  }

  static async createSchedule(workspaceId: string, userId: string, payload: unknown) {
    const parsed = CreateScheduleSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const schedule = await CampaignModel.createSchedule({
        ...parsed.data,
        workspaceId,
        userId
      });
      return NextResponse.json({ success: true, data: schedule }, { status: 201 });
    } catch (error: any) {
      console.error("Error creating schedule:", error);
      return NextResponse.json({ success: false, error: "Failed to create schedule" }, { status: 500 });
    }
  }

  static async updateSchedule(workspaceId: string, userId: string, scheduleId: string, payload: unknown) {
    const parsed = UpdateScheduleSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      await CampaignModel.updateSchedule(scheduleId, workspaceId, userId, parsed.data);
      return NextResponse.json({ success: true, message: "Schedule updated successfully" });
    } catch (error: any) {
      console.error("Error updating schedule:", error);
      return NextResponse.json({ success: false, error: "Failed to update schedule" }, { status: 500 });
    }
  }

  static async deleteSchedule(workspaceId: string, userId: string, scheduleId: string) {
    try {
      await CampaignModel.deleteSchedule(scheduleId, workspaceId, userId);
      return NextResponse.json({ success: true, message: "Schedule deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting schedule:", error);
      return NextResponse.json({ success: false, error: "Failed to delete schedule" }, { status: 500 });
    }
  }

  static async trackOpen(id: string) {
    try {
      await CampaignModel.updateProgressOpen(id);
      await CampaignModel.pokeNextStepForContact(id);
    } catch (error) {
      console.error("Error tracking open:", error);
    } finally {
      const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
      return new NextResponse(pixel, {
        headers: {
          'Content-Type': 'image/gif',
          'Content-Length': pixel.length.toString(),
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
    }
  }

  static async trackClick(id: string, url?: string) {
    try {
      await CampaignModel.updateProgressClick(id);
      await CampaignModel.pokeNextStepForContact(id);
    } catch (error) {
      console.error("Error tracking click:", error);
    } finally {
      if (url) {
        return NextResponse.redirect(url);
      }
      return new NextResponse("Target URL not found", { status: 404 });
    }
  }

  static async trackUnsubscribe(id: string) {
    try {
      await CampaignModel.updateProgressUnsubscribe(id);
      await CampaignModel.pokeNextStepForContact(id);
      return new NextResponse("Unsubscribed successfully. You will no longer receive emails from this campaign.");
    } catch (error) {
      console.error("Error tracking unsubscribe:", error);
      return new NextResponse("Failed to unsubscribe", { status: 500 });
    }
  }

  static async getCampaignDetail(workspaceId: string, campaignId: string, query: { recipientsPage?: number; recipientsLimit?: number; timelineLimit?: number }) {
    try {
      const campaign = await CampaignModel.getCampaignById(campaignId, workspaceId);
      if (!campaign) {
        return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
      }

      const recipientsPage = query.recipientsPage || 1;
      const recipientsLimit = query.recipientsLimit || 50;
      const timelineLimit = query.timelineLimit || 50;

      const [stats, timeline, recipients] = await Promise.all([
        CampaignModel.getRawCampaignProgressStats(campaignId, workspaceId),
        CampaignModel.getCampaignTimeline({ campaignId, workspaceId, page: 1, limit: timelineLimit }),
        CampaignModel.getCampaignRecipients({ campaignId, workspaceId, page: recipientsPage, limit: recipientsLimit, search: '' })
      ]);

      let enrolled = 0;
      let dispatched = 0;
      let emailsSent = 0;
      let linkedinActions = 0;
      let opens = 0;
      let clicks = 0;
      let replies = 0;
      let bounces = 0;
      let failed = 0;
      let unsubscribed = 0;
      let inQueue = 0;

      let emailSentCount = 0;
      let emailOpens = 0;
      let emailClicks = 0;
      let emailReplies = 0;
      let emailBounces = 0;
      let emailHardBounces = 0;
      let emailSoftBounces = 0;
      let emailFailed = 0;

      let linkedinInvitesSent = 0;
      let linkedinInvitesAccepted = 0;
      let linkedinMessagesSent = 0;
      let linkedinReplies = 0;
      let linkedinProfileVisits = 0;
      let linkedinFollows = 0;
      let linkedinFailed = 0;

      for (const record of stats) {
        const category = record.campaignStep.stepType.category;
        const typeName = record.campaignStep.stepType.typeName;

        if (record.status === 'executed' || record.bouncedAt) {
          dispatched++;
          if (category === 'Email') {
            emailsSent++;
            emailSentCount++;
          } else if (category === 'LinkedIn') {
            linkedinActions++;
            if (typeName === 'linkedin_message') {
              linkedinMessagesSent++;
            } else if (typeName === 'linkedin_invite') {
              linkedinInvitesSent++;
            }
          }
        }

        if (record.openCount > 0) {
          opens++;
          if (category === 'Email') {
            emailOpens++;
          }
        }

        if (record.clickCount > 0) {
          clicks++;
          if (category === 'Email') {
            emailClicks++;
          }
        }

        if (record.repliedAt) {
          replies++;
          if (category === 'Email') {
            emailReplies++;
          } else if (category === 'LinkedIn') {
            linkedinReplies++;
          }
        }

        if (record.bouncedAt) {
          bounces++;
          if (category === 'Email') {
            emailBounces++;
            if (record.bounceType === 'hard') emailHardBounces++;
            else emailSoftBounces++;
          }
        }

        if (record.status === 'failed') {
          failed++;
          if (category === 'Email') {
            emailFailed++;
          } else if (category === 'LinkedIn') {
            linkedinFailed++;
          }
        }

        if (record.unsubscribedAt) {
          unsubscribed++;
        }

        if (record.status === 'scheduled' || record.status === 'pending') {
          inQueue++;
        }
      }

      enrolled = await CampaignModel.getCampaignEnrolledCount(campaignId, workspaceId);

      const openRate = dispatched > 0 ? (opens / dispatched) * 100 : 0;
      const ctr = dispatched > 0 ? (clicks / dispatched) * 100 : 0;
      const ctor = opens > 0 ? (clicks / opens) * 100 : 0;
      const replyRate = dispatched > 0 ? (replies / dispatched) * 100 : 0;
      const bounceRate = dispatched > 0 ? (bounces / dispatched) * 100 : 0;

      const emailOpenRate = emailSentCount > 0 ? (emailOpens / emailSentCount) * 100 : 0;
      const emailCtr = emailSentCount > 0 ? (emailClicks / emailSentCount) * 100 : 0;
      const emailCtor = emailOpens > 0 ? (emailClicks / emailOpens) * 100 : 0;
      const emailReplyRate = emailSentCount > 0 ? (emailReplies / emailSentCount) * 100 : 0;

      const acceptanceRate = linkedinInvitesSent > 0 ? (linkedinInvitesAccepted / linkedinInvitesSent) * 100 : 0;

      const progress = [
        { stage: 'Enrolled', count: enrolled, pct: 100 },
        { stage: 'Sent', count: dispatched, pct: enrolled > 0 ? (dispatched / enrolled) * 100 : 0 },
        { stage: 'Replied', count: replies, pct: dispatched > 0 ? (replies / dispatched) * 100 : 0 }
      ];

      const mappedRecipients = recipients.items.map((r: any) => ({
        id: r.id,
        name: `${r.contact.firstName} ${r.contact.lastName || ''}`.trim(),
        email: r.contact.workEmail || r.contact.enrichedEmail || r.contact.homeEmail || null,
        linkedin: r.contact.linkedinUrl || null,
        channel: campaign.channelType === 'email' ? 'Email' as const : campaign.channelType === 'linkedin' ? 'LinkedIn' as const : 'Multi-channel' as const,
        step: r.progressRecords[0]?.campaignStep?.stepType?.displayName || 'None',
        status: r.status,
        opens: r.progressRecords.reduce((sum: number, pr: any) => sum + pr.openCount, 0),
        clicks: r.progressRecords.reduce((sum: number, pr: any) => sum + pr.clickCount, 0),
        replies: r.progressRecords.filter((pr: any) => pr.repliedAt).length,
        bounce: r.progressRecords[0]?.bouncedAt ? { type: r.progressRecords[0].bounceType || 'hard', reason: r.progressRecords[0].errorLog || 'Bounced' } : null,
        unsubscribed: r.progressRecords.some((pr: any) => pr.unsubscribedAt),
        error: r.progressRecords[0]?.errorLog || null,
        scheduledAt: r.progressRecords[0]?.scheduledAt?.toISOString() || null
      }));

      const mappedActivity = timeline.items.map((t: any) => ({
        id: t.id,
        timestamp: (t.executedAt || t.createdAt).toISOString(),
        prospect: `${t.campaignContact.contact.firstName} ${t.campaignContact.contact.lastName || ''}`.trim(),
        step: t.campaignStep.stepType.displayName,
        action: t.status === 'executed' ? 'Message Sent' : t.status === 'failed' ? 'Failed' : t.status,
        channel: t.campaignStep.stepType.category,
        status: t.status === 'executed' ? 'success' as const : t.status === 'failed' ? 'failed' as const : 'pending' as const,
        error: t.errorLog,
        scheduledAt: t.scheduledAt?.toISOString() || null
      }));

      const payload = {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        channel: campaign.channelType,
        folder: campaign.folder?.name || null,
        createdAt: campaign.createdAt.toISOString(),
        updatedAt: campaign.updatedAt.toISOString(),
        performance: {
          enrolled,
          dispatched,
          emailsSent,
          linkedinActions,
          opens,
          openRate,
          clicks,
          ctr,
          ctor,
          replies,
          replyRate,
          bounces,
          bounceRate,
          failed,
          unsubscribed,
          inQueue,
          nextSendAt: null
        },
        ...(campaign.channelType !== 'linkedin' && {
          email: {
            sent: emailSentCount,
            opens: emailOpens,
            openRate: emailOpenRate,
            clicks: emailClicks,
            ctr: emailCtr,
            ctor: emailCtor,
            replies: emailReplies,
            replyRate: emailReplyRate,
            hardBounces: emailHardBounces,
            softBounces: emailSoftBounces,
            failed: emailFailed
          }
        }),
        ...(campaign.channelType !== 'email' && {
          linkedin: {
            invitesSent: linkedinInvitesSent,
            invitesAccepted: linkedinInvitesAccepted,
            acceptanceRate,
            messagesSent: linkedinMessagesSent,
            replies: linkedinReplies,
            profileVisits: linkedinProfileVisits,
            follows: linkedinFollows,
            failed: linkedinFailed
          }
        }),
        progress,
        recipients: {
          items: mappedRecipients,
          total: recipients.total,
          page: recipientsPage,
          limit: recipientsLimit
        },
        activity: {
          items: mappedActivity,
          total: timeline.total,
          page: 1,
          limit: timelineLimit
        }
      };

      return NextResponse.json({ success: true, data: payload });
    } catch (error: any) {
      console.error('Error fetching campaign detail:', error);
      return NextResponse.json({ success: false, error: 'Failed to fetch campaign detail' }, { status: 500 });
    }
  }

  static async getCampaignRecipients(workspaceId: string, campaignId: string, query: { page?: number; limit?: number; search?: string; status?: string; sort?: string }) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 50;
      const search = query.search || '';
      const statusFilter = query.status;
      const sortBy = query.sort;

      const recipients = await CampaignModel.getCampaignRecipients({
        campaignId,
        workspaceId,
        page,
        limit,
        search,
        statusFilter,
        sortBy
      });

      const mapped = recipients.items.map((r: any) => ({
        id: r.id,
        name: `${r.contact.firstName} ${r.contact.lastName || ''}`.trim(),
        email: r.contact.workEmail || r.contact.enrichedEmail || r.contact.homeEmail || null,
        linkedin: r.contact.linkedinUrl || null,
        title: r.contact.title || null,
        company: r.contact.company || null,
        channel: r.campaign.channelType === 'email' ? 'Email' as const : r.campaign.channelType === 'linkedin' ? 'LinkedIn' as const : 'Multi-channel' as const,
        step: r.progressRecords[0]?.campaignStep?.stepType?.displayName || 'None',
        status: r.status,
        opens: r.progressRecords.reduce((sum: number, pr: any) => sum + pr.openCount, 0),
        clicks: r.progressRecords.reduce((sum: number, pr: any) => sum + pr.clickCount, 0),
        replies: r.progressRecords.filter((pr: any) => pr.repliedAt).length,
        bounce: r.progressRecords[0]?.bouncedAt ? { type: r.progressRecords[0].bounceType || 'hard', reason: r.progressRecords[0].errorLog || 'Bounced' } : null,
        unsubscribed: r.progressRecords.some((pr: any) => pr.unsubscribedAt),
        error: r.progressRecords[0]?.errorLog || null,
        scheduledAt: r.progressRecords[0]?.scheduledAt?.toISOString() || null
      }));

      return NextResponse.json({
        success: true,
        data: {
          items: mapped,
          total: recipients.total,
          page,
          limit
        }
      });
    } catch (error: any) {
      console.error('Error fetching campaign recipients:', error);
      return NextResponse.json({ success: false, error: 'Failed to fetch recipients' }, { status: 500 });
    }
  }

  static async getCampaignActivity(workspaceId: string, campaignId: string, query: { page?: number; limit?: number; filter?: string }) {
    try {
      const page = query.page || 1;
      const limit = query.limit || 50;
      const filter = query.filter;

      const timeline = await CampaignModel.getCampaignTimeline({
        campaignId,
        workspaceId,
        page,
        limit,
        statusFilter: filter
      });

      const mapped = timeline.items.map((t: any) => ({
        id: t.id,
        timestamp: (t.executedAt || t.createdAt).toISOString(),
        prospect: `${t.campaignContact.contact.firstName} ${t.campaignContact.contact.lastName || ''}`.trim(),
        step: t.campaignStep.stepType.displayName,
        action: t.status === 'executed' ? 'Message Sent' : t.status === 'failed' ? 'Failed' : t.status,
        channel: t.campaignStep.stepType.category,
        status: t.status === 'executed' ? 'success' as const : t.status === 'failed' ? 'failed' as const : 'pending' as const,
        error: t.errorLog,
        scheduledAt: t.scheduledAt?.toISOString() || null
      }));

      return NextResponse.json({
        success: true,
        data: {
          items: mapped,
          total: timeline.total,
          page,
          limit
        }
      });
    } catch (error: any) {
      console.error('Error fetching campaign activity:', error);
      return NextResponse.json({ success: false, error: 'Failed to fetch activity' }, { status: 500 });
    }
  }

  static async getCampaignInsights(workspaceId: string, campaignId: string, query: { range?: string }) {
    try {
      const range = query.range || '14d';
      const cacheKey = `campaign_insights:${campaignId}:${workspaceId}:${range}`;
      let redis;
      try {
        redis = await getRedisConnection();
      } catch (err) {
        console.warn('Redis not available, caching skipped', err);
      }

      if (redis) {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return NextResponse.json({ success: true, data: JSON.parse(cached) });
        }
      }

      const campaign = await CampaignModel.getCampaignById(campaignId, workspaceId);
      if (!campaign) {
        return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
      }

      const stats = await CampaignModel.getRawCampaignProgressStats(campaignId, workspaceId);

      // Funnel & per-step calculation
      const stepStatsMap = new Map<string, { sent: number; opened: number; replied: number; bounce: number; type: string; name: string }>();
      for (const step of campaign.steps) {
        stepStatsMap.set(step.id, {
          sent: 0,
          opened: 0,
          replied: 0,
          bounce: 0,
          type: step.stepType.category,
          name: step.stepType.displayName
        });
      }

      for (const record of stats) {
        const stepStats = stepStatsMap.get(record.campaignStepId);
        if (stepStats) {
          if (record.status === 'executed' || record.bouncedAt) stepStats.sent++;
          if (record.openCount > 0) stepStats.opened++;
          if (record.repliedAt) stepStats.replied++;
          if (record.bouncedAt) stepStats.bounce++;
        }
      }

      const funnel = [];
      const perStep = [];
      let previousSent = 0;

      for (const [_, ss] of stepStatsMap) {
        const replyRate = ss.sent > 0 ? (ss.replied / ss.sent) * 100 : 0;
        const rate = ss.sent > 0 ? (ss.sent / (previousSent || ss.sent)) * 100 : 100;
        const drop = previousSent > 0 ? ((previousSent - ss.sent) / previousSent) * 100 : 0;

        funnel.push({
          step: ss.name,
          sent: ss.sent,
          replied: ss.replied,
          rate,
          drop,
          tone: ss.replied > 0 ? 'positive' : 'neutral'
        });

        perStep.push({
          step: ss.name,
          type: ss.type,
          sent: ss.sent,
          opened: ss.opened,
          replied: ss.replied,
          bounce: ss.bounce,
          replyRate
        });

        previousSent = ss.sent;
      }

      const trendsMap = new Map<string, { replies: number; bounces: number }>();
      const limitDays = range === '7d' ? 7 : range === '30d' ? 30 : 14;
      for (let i = limitDays - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = d.toISOString().split('T')[0];
        trendsMap.set(dayStr, { replies: 0, bounces: 0 });
      }

      for (const record of stats) {
        if (record.repliedAt) {
          const day = record.repliedAt.toISOString().split('T')[0];
          if (trendsMap.has(day)) trendsMap.get(day)!.replies++;
        }
        if (record.bouncedAt) {
          const day = record.bouncedAt.toISOString().split('T')[0];
          if (trendsMap.has(day)) trendsMap.get(day)!.bounces++;
        }
      }

      const trends = Array.from(trendsMap.entries()).map(([day, val]) => ({
        day,
        replies: val.replies,
        bounces: val.bounces
      }));

      const insightsPayload = {
        funnel,
        perStep,
        channels: {
          linkedin: { sent: 0, replyRate: 0, bounceRate: 0 },
          email: { sent: 0, replyRate: 0, bounceRate: 0 }
        },
        sentiment: { positive: 0, neutral: 0, negative: 0 },
        heatmap: {
          values: Array(7).fill(0).map(() => Array(24).fill(0)),
          bestDay: 0,
          bestSlot: 0
        },
        [`trend${limitDays}`]: trends
      };

      if (redis) {
        await redis.set(cacheKey, JSON.stringify(insightsPayload), 'EX', 300);
      }

      return NextResponse.json({ success: true, data: insightsPayload });
    } catch (error: any) {
      console.error('Error fetching insights:', error);
      return NextResponse.json({ success: false, error: 'Failed to fetch insights' }, { status: 500 });
    }
  }

  static async getCampaignStatsAggregated(workspaceId: string, userId: string, query: { channel?: string; range?: string }) {
    try {
      const channel = query.channel;
      const range = query.range || '7d';

      const stats = await CampaignModel.getCampaignStatsAggregated({
        workspaceId,
        userId,
        channelType: channel,
        range
      });

      return NextResponse.json({ success: true, data: stats });
    } catch (error: any) {
      console.error('Error fetching aggregated stats:', error);
      return NextResponse.json({ success: false, error: 'Failed to fetch aggregated stats' }, { status: 500 });
    }
  }
}

