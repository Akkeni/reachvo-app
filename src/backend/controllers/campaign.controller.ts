import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CampaignModel } from '@/backend/models/campaign.model';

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
    step_type_id: z.string().cuid(),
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
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    try {
      const result = await CampaignModel.saveCampaignSteps(campaignId, parsed.data.steps, workspaceId);
      
      try {
        await CampaignModel.resumeCompletedCampaignContacts(campaignId, workspaceId);
      } catch (resumeError) {
        console.error("Error resuming campaign contacts:", resumeError);
      }

      return NextResponse.json({ success: true, idMap: result.idMap });
    } catch (error: any) {
      console.error("Error saving sequence:", error);
      return NextResponse.json({ success: false, error: "Failed to save sequence" }, { status: 500 });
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

  static async getCampaignRecipients(workspaceId: string, campaignId: string, search: string = '') {
    try {
      const recipients = await CampaignModel.getCampaignRecipients(campaignId, workspaceId, search);
      return NextResponse.json({ success: true, data: recipients });
    } catch (error: any) {
      console.error("Error fetching recipients:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch recipients" }, { status: 500 });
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
    try {
      const stats = await CampaignModel.getCampaignStats(campaignId, workspaceId);
      return NextResponse.json({ success: true, data: stats });
    } catch (error: any) {
      console.error("Error fetching stats:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch stats" }, { status: 500 });
    }
  }

  static async getCampaignTimeline(workspaceId: string, campaignId: string) {
    try {
      const timeline = await CampaignModel.getCampaignTimeline(campaignId, workspaceId);
      return NextResponse.json({ success: true, data: timeline });
    } catch (error: any) {
      console.error("Error fetching timeline:", error);
      return NextResponse.json({ success: false, error: "Failed to fetch timeline" }, { status: 500 });
    }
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
}
