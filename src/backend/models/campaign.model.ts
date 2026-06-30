import { prisma } from '@/lib/prisma';

export interface CampaignStepInput {
  id?: string;
  tempId?: string;
  step_type_id: string;
  delay_time?: number;
  delay_unit?: string;
  config_data?: any;
  branch?: string;
  parent_step_id?: string;
}

export class CampaignModel {
  static async getCampaignStepTypes() {
    return prisma.campaignStepType.findMany({
      orderBy: [
        { category: 'asc' },
        { id: 'asc' }
      ]
    });
  }

  static async resolveStepTypeId(stepTypeIdentifier: string) {
    const stepTypes = await this.getCampaignStepTypes();
    
    const stepType = stepTypes.find(
      t => t.id === stepTypeIdentifier || t.typeName === stepTypeIdentifier
    );
    
    if (!stepType) {
      throw new Error(`Step type not found: ${stepTypeIdentifier}`);
    }
    
    return stepType.id;
  }

  static async getCampaignSteps(campaignId: string, workspaceId: string) {
    return prisma.campaignStep.findMany({
      where: {
        campaignId,
        campaign: { workspaceId }
      },
      include: {
        stepType: true
      },
      orderBy: {
        stepOrder: 'asc'
      }
    });
  }

  static async getFolders(workspaceId: string, userId: string) {
    return prisma.campaignFolder.findMany({
      where: { workspaceId, userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async createFolder(params: { workspaceId: string; userId: string; name: string }) {
    return prisma.campaignFolder.create({
      data: params
    });
  }

  static async updateFolder(id: string, workspaceId: string, data: { name: string }) {
    return prisma.campaignFolder.updateMany({
      where: { id, workspaceId },
      data
    });
  }

  static async deleteFolder(id: string, workspaceId: string) {
    return prisma.campaignFolder.deleteMany({
      where: { id, workspaceId }
    });
  }

  static async getTags(workspaceId: string, userId: string) {
    return prisma.campaignTag.findMany({
      where: { workspaceId, userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async createTag(params: { workspaceId: string; userId: string; name: string }) {
    return prisma.campaignTag.create({
      data: params
    });
  }

  static async updateTag(id: string, workspaceId: string, data: { name: string }) {
    return prisma.campaignTag.updateMany({
      where: { id, workspaceId },
      data
    });
  }

  static async deleteTag(id: string, workspaceId: string) {
    return prisma.campaignTag.deleteMany({
      where: { id, workspaceId }
    });
  }

  static async createCampaign(params: {
    workspaceId: string;
    userId: string;
    name: string;
    folderId?: string | null;
    scheduleId?: string | null;
    channelType?: string;
  }) {
    return prisma.campaign.create({
      data: params
    });
  }

  static async updateCampaign(id: string, workspaceId: string, data: any) {
    return prisma.campaign.updateMany({
      where: { id, workspaceId },
      data
    });
  }

  static async softDeleteCampaign(id: string, workspaceId: string) {
    return prisma.campaign.updateMany({
      where: { id, workspaceId },
      data: {
        deletedAt: new Date()
      }
    });
  }

  static async mapTagToCampaign(campaignId: string, tagId: string, workspaceId: string) {
    return prisma.campaignTagMapping.create({
      data: {
        campaignId,
        tagId,
        workspaceId
      }
    });
  }

  static async unmapTagFromCampaign(campaignId: string, tagId: string, workspaceId: string) {
    return prisma.campaignTagMapping.deleteMany({
      where: { campaignId, tagId, workspaceId }
    });
  }

  static async getCampaigns(workspaceId: string, userId: string) {
    const campaigns = await prisma.campaign.findMany({
      where: { workspaceId, userId, deletedAt: null },
      include: {
        folder: true,
        tagMappings: {
          include: {
            tag: true
          }
        },
        campaignContacts: {
          select: {
            id: true,
            status: true
          }
        },
        steps: {
          orderBy: { stepOrder: 'asc' },
          take: 1,
          include: {
            stepType: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Map to custom payload similar to campaigns.js
    return Promise.all(campaigns.map(async (c) => {
      const recipientsTotal = c.campaignContacts.length;
      const recipientsCompleted = c.campaignContacts.filter(cc => ['completed', 'unsubscribed'].includes(cc.status)).length;
      
      let sender = '';
      if (c.steps.length > 0) {
        const firstStep = c.steps[0];
        const config = (firstStep.configData as any) || {};
        const senderId = config.sender_id;
        
        if (senderId) {
          if (firstStep.stepType.typeName === 'email') {
            const emailAcc = await prisma.userEmailAccount.findUnique({
              where: { id: senderId }
            });
            if (emailAcc) sender = emailAcc.email || '';
          } else if (firstStep.stepType.typeName.startsWith('linkedin_')) {
            const linkedinAcc = await prisma.userLinkedInAccount.findUnique({
              where: { unipileAccountId: senderId }
            });
            if (linkedinAcc) sender = linkedinAcc.fullName || linkedinAcc.linkedinEmail || '';
          }
        }
      }

      return {
        ...c,
        folder_name: c.folder?.name || null,
        tag_names: c.tagMappings.map(m => m.tag.name).join(','),
        tag_ids: c.tagMappings.map(m => m.tag.id).join(','),
        recipients_total: recipientsTotal,
        recipients_completed: recipientsCompleted,
        sender
      };
    }));
  }

  static async saveCampaignSteps(campaignId: string, steps: CampaignStepInput[], workspaceId: string) {
    return prisma.$transaction(async (tx) => {
      // Find campaign and verify ownership
      const campaign = await tx.campaign.findFirst({
        where: { id: campaignId, workspaceId }
      });
      if (!campaign) throw new Error('Campaign not found or access denied.');

      const existingSteps = await tx.campaignStep.findMany({
        where: { campaignId }
      });

      const existingDbIds = existingSteps.map(s => s.id);
      const idMap: Record<string, string> = {};
      const incomingStepIds: string[] = [];

      // Pass 1: Upsert all steps to get concrete IDs (ignoring parent relation)
      for (let index = 0; index < steps.length; index++) {
        const step = steps[index];
        const realId = (step.tempId && !step.tempId.toString().startsWith('step_')) ? step.tempId : step.id;

        const stepData = {
          campaignId,
          stepTypeId: step.step_type_id,
          stepOrder: index,
          delayTime: step.delay_time || 0,
          delayUnit: step.delay_unit || 'days',
          configData: step.config_data || null,
          branch: step.branch || 'main'
        };

        if (realId && existingDbIds.includes(realId)) {
          await tx.campaignStep.update({
            where: { id: realId },
            data: stepData
          });
          idMap[step.tempId || step.id || ''] = realId;
          incomingStepIds.push(realId);
        } else {
          const newStep = await tx.campaignStep.create({
            data: stepData
          });
          idMap[step.tempId || step.id || ''] = newStep.id;
          incomingStepIds.push(newStep.id);
        }
      }

      // Pass 2: Update parent relations with concrete IDs
      for (const step of steps) {
        const realId = idMap[step.tempId || step.id || ''];
        const resolvedParentId = step.parent_step_id ? idMap[step.parent_step_id] : null;
        if (realId) {
          await tx.campaignStep.update({
            where: { id: realId },
            data: { parentStepId: resolvedParentId }
          });
        }
      }

      // Pass 3: Delete removed steps
      const idsToDelete = existingDbIds.filter(id => !incomingStepIds.includes(id));
      for (const id of idsToDelete) {
        await tx.campaignContactProgress.deleteMany({
          where: {
            campaignStepId: id,
            status: { in: ['pending', 'scheduled'] }
          }
        });

        const activeProgressCount = await tx.campaignContactProgress.count({
          where: { campaignStepId: id }
        });

        if (activeProgressCount === 0) {
          await tx.campaignStep.delete({
            where: { id }
          });
        }
      }

      return { success: true, idMap };
    });
  }

  static async bulkCreateContacts(workspaceId: string, contactsInput: { name: string; email?: string | null; company?: string | null; title?: string | null }[]) {
    const user = await prisma.user.findFirst({
      where: { workspaceId }
    });
    if (!user) throw new Error("No user found in active workspace to assign contacts.");

    const createdIds: string[] = [];
    
    for (const c of contactsInput) {
      const parts = c.name.trim().split(/\s+/);
      const firstName = parts[0] || "Prospect";
      const lastName = parts.slice(1).join(" ") || "";

      const contact = await prisma.contact.create({
        data: {
          workspaceId,
          userId: user.id,
          firstName,
          lastName,
          workEmail: c.email,
          company: c.company,
          title: c.title,
          isImported: true
        }
      });
      createdIds.push(contact.id);
    }
    return createdIds;
  }

  static async assignContactsToCampaign(campaignId: string, contactIds: string[], workspaceId: string) {
    return prisma.$transaction(async (tx) => {
      // 1. Get currently assigned contact IDs
      const current = await tx.campaignContact.findMany({
        where: { campaignId, workspaceId },
        select: { contactId: true }
      });
      const currentIds = current.map(c => c.contactId);

      // 2. Identify contacts to remove (in db but not in contactIds)
      const toRemove = currentIds.filter(id => !contactIds.includes(id));
      if (toRemove.length > 0) {
        await tx.campaignContact.deleteMany({
          where: {
            campaignId,
            workspaceId,
            contactId: { in: toRemove }
          }
        });
      }

      // 3. Identify contacts to add (in contactIds but not in db)
      const toAdd = contactIds.filter(id => !currentIds.includes(id));
      if (toAdd.length > 0) {
        const values = toAdd.map(contactId => ({
          workspaceId,
          campaignId,
          contactId,
          status: 'active'
        }));
        await tx.campaignContact.createMany({
          data: values,
          skipDuplicates: true
        });
      }
    });
  }

  static async removeContactsFromCampaign(campaignId: string, contactIds: string[], workspaceId: string) {
    if (!contactIds.length) return;
    return prisma.campaignContact.deleteMany({
      where: {
        campaignId,
        workspaceId,
        contactId: { in: contactIds }
      }
    });
  }

  static async getGlobalRecentContacts(workspaceId: string, userId: string) {
    const list = await prisma.campaignContact.findMany({
      where: {
        workspaceId,
        campaign: { userId },
        contact: { deletedAt: null }
      },
      include: {
        contact: true
      },
      orderBy: { id: 'desc' },
      take: 20
    });

    const uniqueContacts: any[] = [];
    const seenIds = new Set<string>();

    for (const item of list) {
      if (!seenIds.has(item.contactId)) {
        seenIds.add(item.contactId);
        uniqueContacts.push({
          ...item.contact,
          full_name: `${item.contact.firstName} ${item.contact.lastName || ''}`.trim()
        });
      }
    }

    return uniqueContacts;
  }

  static async initializeProgressForCampaign(campaignId: string, workspaceId: string) {
    return prisma.$transaction(async (tx) => {
      const campaign = await tx.campaign.findFirst({
        where: { id: campaignId, workspaceId },
        include: { schedule: true }
      });
      if (!campaign) throw new Error('Campaign not found');

      const activeContacts = await tx.campaignContact.findMany({
        where: { campaignId, status: 'active' }
      });
      if (!activeContacts.length) return { success: true, count: 0 };

      const firstStep = await tx.campaignStep.findFirst({
        where: { campaignId },
        orderBy: { stepOrder: 'asc' }
      });
      if (!firstStep) return { success: true, count: 0 };

      const sendInterval = campaign.schedule?.sendInterval ?? campaign.sendInterval ?? 5;
      let lastSlot = campaign.scheduledAt ? new Date(campaign.scheduledAt) : new Date();

      const progressEntries = [];
      for (const contact of activeContacts) {
        const nextSlot = this.getNextValidSlot(lastSlot, campaign.schedule);
        
        // Calculate next slot using schedule interval
        const tempSlot = new Date(nextSlot);
        tempSlot.setMinutes(tempSlot.getMinutes() + sendInterval);
        lastSlot = tempSlot;

        progressEntries.push({
          workspaceId,
          campaignContactId: contact.id,
          campaignStepId: firstStep.id,
          status: 'pending',
          scheduledAt: nextSlot
        });
      }

      await tx.campaignContactProgress.createMany({
        data: progressEntries
      });

      return { success: true, count: activeContacts.length };
    });
  }

  private static getNextValidSlot(startTime: Date, schedule: any) {
    if (!schedule || !schedule.workingDays) return startTime;

    const tz = schedule.timezone || 'UTC';
    const workingDays = schedule.workingDays; // Already an Int[] in prisma
    const startHour = schedule.startTime || '09:00:00';
    const endHour = schedule.endTime || '17:00:00';

    const parseTime = (timeStr: string) => {
      const [h, m, s] = timeStr.split(':').map(Number);
      return { h, m, s };
    };

    const start = parseTime(startHour);
    const end = parseTime(endHour);

    // Calculate timezone difference offset to run logic locally in target timezone
    let offset = 0;
    try {
      const utcDate = new Date(startTime.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(startTime.toLocaleString('en-US', { timeZone: tz }));
      offset = tzDate.getTime() - utcDate.getTime();
    } catch (e) {
      console.warn(`[Campaign scheduling] Failed to calculate offset for timezone: ${tz}, falling back to UTC`, e);
    }

    const current = new Date(startTime.getTime() + offset);
    let attempts = 0;

    while (attempts < 5000) {
      attempts++;
      const currentDay = current.getUTCDay();

      // Format current day checks
      if (!workingDays.includes(currentDay)) {
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(start.h, start.m, start.s, 0);
        continue;
      }

      const currentHour = current.getUTCHours();
      const currentMinute = current.getUTCMinutes();

      const isBeforeWork = currentHour < start.h || (currentHour === start.h && currentMinute < start.m);
      const isAfterWork = currentHour > end.h || (currentHour === end.h && currentMinute >= end.m);

      if (isBeforeWork) {
        current.setUTCHours(start.h, start.m, start.s, 0);
        continue;
      }

      if (isAfterWork) {
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(start.h, start.m, start.s, 0);
        continue;
      }

      // Convert back to real UTC time
      return new Date(current.getTime() - offset);
    }

    return startTime;
  }

  static async getPendingProgressEntries(limit: number = 20) {
    const list = await prisma.campaignContactProgress.findMany({
      where: {
        status: { in: ['pending', 'scheduled'] },
        scheduledAt: { lte: new Date() },
        campaignContact: {
          campaign: {
            status: 'active'
          }
        }
      },
      include: {
        campaignStep: {
          include: {
            stepType: true
          }
        },
        campaignContact: {
          include: {
            campaign: {
              include: {
                schedule: true
              }
            },
            contact: true
          }
        }
      },
      orderBy: { scheduledAt: 'asc' },
      take: limit
    });

    // Map to custom payload compatible with skoop's query fields
    return list.map(item => {
      const contact = item.campaignContact.contact;
      const campaign = item.campaignContact.campaign;
      const step = item.campaignStep;

      return {
        id: item.id,
        workspaceId: item.workspaceId,
        campaign_contact_id: item.campaignContactId,
        campaign_step_id: item.campaignStepId,
        status: item.status,
        scheduled_at: item.scheduledAt,
        config_data: step.configData,
        step_order: step.stepOrder,
        type_name: step.stepType.typeName,
        category: step.stepType.category,
        campaign_id: campaign.id,
        user_id: campaign.userId,
        contact_id: contact.id,
        work_email: contact.workEmail,
        enriched_email: contact.enrichedEmail,
        home_email: contact.homeEmail,
        first_name: contact.firstName,
        last_name: contact.lastName,
        company: contact.company,
        linkedin_url: contact.linkedinUrl,
        unipile_chat_id: contact.unipileChatId,
        unipile_provider_id: contact.unipileProviderId,
        linkedin_connection_status: contact.linkedinConnectionStatus,
        schedule_id: campaign.scheduleId,
        schedule_timezone: campaign.schedule?.timezone || 'UTC',
        working_days: campaign.schedule?.workingDays ? campaign.schedule.workingDays.join(',') : '1,2,3,4,5',
        start_time: campaign.schedule?.startTime || '09:00:00',
        end_time: campaign.schedule?.endTime || '17:00:00',
        schedule_interval: campaign.schedule?.sendInterval ?? campaign.sendInterval ?? 5
      };
    });
  }

  static async updateProgressStatus(id: string, data: any) {
    const updateData: any = {};
    if (data.status) updateData.status = data.status;
    if (data.scheduled_at) updateData.scheduledAt = data.scheduled_at;
    if (data.executed_at) updateData.executedAt = data.executed_at;
    if (data.error_log !== undefined) updateData.errorLog = data.error_log;
    if (data.message_id !== undefined) updateData.messageId = data.message_id;
    if (data.thread_id !== undefined) updateData.threadId = data.thread_id;
    if (data.bounce_type !== undefined) updateData.bounceType = data.bounce_type;
    if (data.bounced_at !== undefined) updateData.bouncedAt = data.bounced_at;

    return prisma.campaignContactProgress.update({
      where: { id },
      data: updateData
    });
  }

  static async getDailySentCount(emailAccountId: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    return prisma.campaignContactProgress.count({
      where: {
        campaignStep: {
          configData: {
            path: ['sender_id'],
            equals: emailAccountId
          }
        },
        status: 'executed',
        executedAt: { gte: today }
      }
    });
  }

  static async getLinkedInDailyActionCount(unipileAccountId: string, typeName: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    return prisma.campaignContactProgress.count({
      where: {
        campaignStep: {
          stepType: { typeName },
          configData: {
            path: ['sender_id'],
            equals: unipileAccountId
          }
        },
        status: 'executed',
        executedAt: { gte: today }
      }
    });
  }

  static async getLastSentTimeForCampaignAccount(campaignId: string, accountId: string, providerType: string = 'linkedin') {
    const category = providerType === 'linkedin' ? 'LinkedIn' : 'Email';

    const lastProgress = await prisma.campaignContactProgress.findFirst({
      where: {
        campaignStep: {
          campaignId,
          stepType: { category },
          OR: [
            { configData: { path: ['sender_id'], equals: accountId } },
            { configData: { path: ['sender_account_id'], equals: accountId } }
          ]
        },
        status: 'executed'
      },
      orderBy: { executedAt: 'desc' }
    });

    return lastProgress?.executedAt || null;
  }

  static async getAccountLastActivityTime(accountId: string, providerType: string = 'linkedin') {
    const category = providerType === 'linkedin' ? 'LinkedIn' : 'Email';

    const lastProgress = await prisma.campaignContactProgress.findFirst({
      where: {
        campaignStep: {
          stepType: { category },
          OR: [
            { configData: { path: ['sender_id'], equals: accountId } },
            { configData: { path: ['sender_account_id'], equals: accountId } }
          ]
        },
        status: 'executed'
      },
      orderBy: { executedAt: 'desc' }
    });

    return lastProgress?.executedAt || null;
  }

  static async getEmailAccountById(id: string) {
    return prisma.userEmailAccount.findUnique({
      where: { id }
    });
  }

  static async getLinkedInAccountByUnipileId(unipileAccountId: string) {
    return prisma.userLinkedInAccount.findUnique({
      where: { unipileAccountId }
    });
  }

  static async getNextStepInSequence(campaignId: string, currentStepId: string | null, branch: string = 'main') {
    const findImmediate = async (parentId: string | null, stepBranch: string) => {
      if (!parentId) {
        return prisma.campaignStep.findFirst({
          where: { campaignId, parentStepId: null, branch: 'main' },
          orderBy: { stepOrder: 'asc' }
        });
      }
      return prisma.campaignStep.findFirst({
        where: { campaignId, parentStepId: parentId, branch: stepBranch },
        orderBy: { stepOrder: 'asc' }
      });
    };

    const findNext = async (stepId: string | null, stepBranch: string): Promise<any> => {
      const child = await findImmediate(stepId, stepBranch);
      if (child) return child;
      if (stepBranch !== 'main') return findNext(stepId, 'main');
      if (stepId) return findMergePoint(stepId);
      return null;
    };

    const findMergePoint = async (stepId: string): Promise<any> => {
      const step = await prisma.campaignStep.findUnique({
        where: { id: stepId },
        select: { parentStepId: true, branch: true }
      });
      if (!step || !step.parentStepId) return null;
      if (step.branch !== 'main') return findNext(step.parentStepId, 'main');
      return findMergePoint(step.parentStepId);
    };

    return findNext(currentStepId, branch);
  }

  static async resumeCompletedCampaignContacts(campaignId: string, workspaceId: string) {
    return prisma.$transaction(async (tx) => {
      const contacts = await tx.campaignContact.findMany({
        where: { campaignId, workspaceId, status: 'completed' }
      });
      if (!contacts.length) return { success: true, count: 0 };

      let resumedCount = 0;
      for (const contact of contacts) {
        const lastProgress = await tx.campaignContactProgress.findFirst({
          where: { campaignContactId: contact.id, status: 'executed' },
          orderBy: { executedAt: 'desc' }
        });

        if (lastProgress) {
          const nextStep = await this.getNextStepInSequence(campaignId, lastProgress.campaignStepId, 'main');
          if (nextStep) {
            await tx.campaignContactProgress.create({
              data: {
                workspaceId,
                campaignContactId: contact.id,
                campaignStepId: nextStep.id,
                status: 'pending',
                scheduledAt: new Date()
              }
            });

            await tx.campaignContact.update({
              where: { id: contact.id },
              data: { status: 'active' }
            });

            resumedCount++;
          }
        }
      }

      if (resumedCount > 0) {
        await tx.campaign.updateMany({
          where: { id: campaignId, workspaceId, status: 'completed' },
          data: { status: 'active' }
        });
      }

      return { success: true, count: resumedCount };
    });
  }

  static async createProgressEntry(contactId: string, stepId: string, scheduledAt: Date, workspaceId: string) {
    return prisma.campaignContactProgress.create({
      data: {
        workspaceId,
        campaignContactId: contactId,
        campaignStepId: stepId,
        status: 'pending',
        scheduledAt
      }
    });
  }

  static async updateCampaignContactStatus(campaignContactId: string, status: string) {
    return prisma.campaignContact.update({
      where: { id: campaignContactId },
      data: { status }
    });
  }

  static async resetCampaignContactsStatus(campaignId: string, workspaceId: string, fromStatus: string = 'completed', toStatus: string = 'active') {
    return prisma.campaignContact.updateMany({
      where: { campaignId, workspaceId, status: fromStatus },
      data: { status: toStatus }
    });
  }

  static async checkCampaignCompletion(campaignId: string) {
    // 1. Check for pending tasks
    const pendingCount = await prisma.campaignContactProgress.count({
      where: {
        campaignContact: { campaignId },
        status: { in: ['pending', 'scheduled'] }
      }
    });

    if (pendingCount > 0) return false;

    // 2. Check for active contacts not yet started
    const unstartedCount = await prisma.campaignContact.count({
      where: {
        campaignId,
        status: 'active',
        progressRecords: { none: {} }
      }
    });

    return unstartedCount === 0;
  }

  static async updateProgressOpen(progressId: string) {
    const progress = await prisma.campaignContactProgress.update({
      where: { id: progressId },
      data: {
        openedAt: new Date(),
        openCount: { increment: 1 }
      },
      include: {
        campaignStep: true
      }
    });

    const config = (progress.campaignStep?.configData as any) || {};
    return config.sender_id;
  }

  static async updateProgressClick(progressId: string) {
    const progress = await prisma.campaignContactProgress.update({
      where: { id: progressId },
      data: {
        clickedAt: new Date(),
        clickCount: { increment: 1 }
      },
      include: {
        campaignStep: true
      }
    });

    const config = (progress.campaignStep?.configData as any) || {};
    return config.sender_id;
  }

  static async updateProgressUnsubscribe(progressId: string) {
    const progress = await prisma.campaignContactProgress.update({
      where: { id: progressId },
      data: {
        unsubscribedAt: new Date()
      },
      include: {
        campaignStep: true
      }
    });

    await prisma.campaignContact.update({
      where: { id: progress.campaignContactId },
      data: { status: 'unsubscribed' }
    });

    const config = (progress.campaignStep?.configData as any) || {};
    return config.sender_id;
  }

  static async getCampaignIdByProgressId(progressId: string) {
    const progress = await prisma.campaignContactProgress.findUnique({
      where: { id: progressId },
      include: {
        campaignStep: true
      }
    });
    return progress?.campaignStep?.campaignId || null;
  }

  static async getCampaignStats(campaignId: string, workspaceId: string) {
    const contacts = await prisma.campaignContact.findMany({
      where: { campaignId, workspaceId },
      include: {
        contact: true,
        progressRecords: {
          include: {
            campaignStep: {
              include: {
                stepType: true
              }
            }
          }
        }
      }
    });

    const totalRecipients = contacts.length;
    let sentTotal = 0;
    let repliedTotal = 0;
    let openedTotal = 0;
    let clickedTotal = 0;
    let bouncedTotal = 0;

    let emailSentTotal = 0;
    let emailOpenedTotal = 0;
    let emailClickedTotal = 0;
    let emailBouncedTotal = 0;
    let emailRepliedTotal = 0;

    let liInvitesSent = 0;
    let liMessagesSent = 0;
    let liFollowSent = 0;
    let liRepliedTotal = 0;
    let liReadTotal = 0;
    let liClickedTotal = 0;
    let liFailedTotal = 0;
    let liAcceptsTotal = 0;
    let liQueuedTotal = 0;

    let failedTotal = 0;
    let unsubscribedTotal = 0;
    let inQueueTotal = 0;
    let nextSendTime: Date | null = null;

    for (const c of contacts) {
      if (c.status === 'unsubscribed') unsubscribedTotal++;

      for (const p of c.progressRecords) {
        const typeName = p.campaignStep.stepType.typeName;
        const category = p.campaignStep.stepType.category;

        if (['pending', 'scheduled'].includes(p.status)) {
          inQueueTotal++;
          if (p.scheduledAt) {
            if (!nextSendTime || p.scheduledAt < nextSendTime) {
              nextSendTime = p.scheduledAt;
            }
          }
        }

        if (p.status === 'failed' && !p.bouncedAt) failedTotal++;

        // Unified Sent & Specifics
        if (['email', 'linkedin_message', 'linkedin_invitation'].includes(typeName)) {
          if (p.status === 'executed' || p.bouncedAt) {
            sentTotal++;
          }
        }

        if (p.repliedAt) repliedTotal++;
        if (p.openCount > 0 || p.repliedAt) openedTotal++;
        if (p.clickCount > 0) clickedTotal++;
        if (p.bouncedAt) bouncedTotal++;

        if (typeName === 'email') {
          if (p.status === 'executed' || p.bouncedAt) emailSentTotal++;
          if (p.openCount > 0 || p.repliedAt) emailOpenedTotal++;
          if (p.clickCount > 0) emailClickedTotal++;
          if (p.bouncedAt) emailBouncedTotal++;
          if (p.repliedAt) emailRepliedTotal++;
        }

        if (typeName === 'linkedin_invitation' && p.status === 'executed') liInvitesSent++;
        if (typeName === 'linkedin_message' && p.status === 'executed') liMessagesSent++;
        if (typeName === 'linkedin_follow' && p.status === 'executed') liFollowSent++;

        const isLiType = typeName.startsWith('linkedin_') || typeName === 'is_first_degree';
        if (isLiType) {
          if (p.repliedAt) liRepliedTotal++;
          if (p.openCount > 0 || p.repliedAt) liReadTotal++;
          if (p.clickCount > 0) liClickedTotal++;
          if (p.status === 'failed') liFailedTotal++;
          if (c.contact.linkedinConnectionStatus === 'connected') liAcceptsTotal++;
          if (['pending', 'scheduled'].includes(p.status)) liQueuedTotal++;
        }
      }
    }

    return {
      total_recipients: totalRecipients,
      sent_total: sentTotal,
      replied_total: repliedTotal,
      opened_total: openedTotal,
      clicked_total: clickedTotal,
      bounced_total: bouncedTotal,
      email_sent_total: emailSentTotal,
      email_opened_total: emailOpenedTotal,
      email_clicked_total: emailClickedTotal,
      email_bounced_total: emailBouncedTotal,
      email_replied_total: emailRepliedTotal,
      li_invites_sent: liInvitesSent,
      li_messages_sent: liMessagesSent,
      li_follow_sent: liFollowSent,
      li_replied_total: liRepliedTotal,
      li_read_total: liReadTotal,
      li_clicked_total: liClickedTotal,
      li_failed_total: liFailedTotal,
      li_accepts_total: liAcceptsTotal,
      li_queued_total: liQueuedTotal,
      failed_total: failedTotal,
      unsubscribed_total: unsubscribedTotal,
      in_queue_total: inQueueTotal,
      next_send_time: nextSendTime
    };
  }

  static async getCampaignOpenCount(campaignId: string, contactId: string) {
    return prisma.campaignContactProgress.count({
      where: {
        campaignStep: { campaignId },
        campaignContact: { contactId },
        openCount: { gte: 1 }
      }
    });
  }

  static async getCampaignClickCount(campaignId: string, contactId: string) {
    return prisma.campaignContactProgress.count({
      where: {
        campaignStep: { campaignId },
        campaignContact: { contactId },
        clickCount: { gte: 1 }
      }
    });
  }

  static async getCampaignContactUnsubscribeStatus(campaignContactId: string) {
    const count = await prisma.campaignContactProgress.count({
      where: {
        campaignContactId,
        unsubscribedAt: { not: null }
      }
    });
    return count > 0;
  }

  static async getLastCallStatusForContact(campaignContactId: string) {
    const item = await prisma.campaignContactProgress.findFirst({
      where: {
        campaignContactId,
        campaignStep: {
          stepType: { typeName: 'call' }
        },
        status: 'executed'
      },
      orderBy: { executedAt: 'desc' }
    });

    if (!item) return null;
    return {
      call_status: item.callStatus,
      call_notes: item.callNotes,
      executed_at: item.executedAt
    };
  }

  static async getProgressEntryById(id: string) {
    const p = await prisma.campaignContactProgress.findUnique({
      where: { id },
      include: {
        campaignStep: {
          include: {
            stepType: true
          }
        }
      }
    });

    if (!p) return null;
    return {
      id: p.id,
      workspaceId: p.workspaceId,
      campaignContactId: p.campaignContactId,
      campaignStepId: p.campaignStepId,
      status: p.status,
      type_name: p.campaignStep.stepType.typeName,
      category: p.campaignStep.stepType.category,
      thread_id: p.threadId,
      message_id: p.messageId
    };
  }

  static async deleteCampaign(campaignId: string, workspaceId: string) {
    return prisma.$transaction(async (tx) => {
      // 1. Delete progress
      await tx.campaignContactProgress.deleteMany({
        where: {
          campaignContact: { campaignId },
          workspaceId
        }
      });

      // 2. Delete campaign contacts
      await tx.campaignContact.deleteMany({
        where: { campaignId, workspaceId }
      });

      // 3. Delete steps
      await tx.campaignStep.deleteMany({
        where: { campaignId }
      });

      // 4. Delete mappings
      await tx.campaignTagMapping.deleteMany({
        where: { campaignId, workspaceId }
      });

      // 5. Delete campaign
      await tx.campaign.deleteMany({
        where: { id: campaignId, workspaceId }
      });

      return { success: true };
    });
  }

  static async checkCampaignOwnership(campaignId: string, userId: string, workspaceId: string) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, userId, workspaceId }
    });
    return !!campaign;
  }

  static async getSchedules(workspaceId: string, userId: string) {
    return prisma.campaignSchedule.findMany({
      where: { workspaceId, userId },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async createSchedule(params: {
    workspaceId: string;
    userId: string;
    name: string;
    timezone?: string;
    workingDays: number[];
    startTime?: string;
    endTime?: string;
    sendInterval?: number;
    isDefault?: boolean;
  }) {
    return prisma.$transaction(async (tx) => {
      if (params.isDefault) {
        await tx.campaignSchedule.updateMany({
          where: { workspaceId: params.workspaceId, userId: params.userId, isDefault: true },
          data: { isDefault: false }
        });
      }

      return tx.campaignSchedule.create({
        data: params
      });
    });
  }

  static async updateSchedule(
    id: string,
    workspaceId: string,
    userId: string,
    data: {
      name?: string;
      timezone?: string;
      workingDays?: number[];
      startTime?: string;
      endTime?: string;
      sendInterval?: number;
      isDefault?: boolean;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.campaignSchedule.updateMany({
          where: { workspaceId, userId, isDefault: true },
          data: { isDefault: false }
        });
      }

      await tx.campaignSchedule.updateMany({
        where: { id, workspaceId, userId },
        data
      });

      return true;
    });
  }

  static async deleteSchedule(id: string, workspaceId: string, userId: string) {
    return prisma.campaignSchedule.deleteMany({
      where: { id, workspaceId, userId }
    });
  }

  static async getCampaignProgressByUnipileInfo(chatId: string, providerId: string, workspaceId: string) {
    const list = await prisma.campaignContactProgress.findMany({
      where: {
        workspaceId,
        status: { in: ['pending', 'scheduled'] },
        campaignContact: {
          contact: {
            OR: [
              { unipileChatId: chatId },
              { unipileProviderId: providerId }
            ]
          }
        }
      }
    });

    return list.map(item => ({ id: item.id }));
  }

  static async findRecentExecutedStepForBounce(senderId: string, email: string, workspaceId: string) {
    const progress = await prisma.campaignContactProgress.findFirst({
      where: {
        workspaceId,
        status: 'executed',
        campaignStep: {
          configData: {
            path: ['sender_id'],
            equals: senderId
          }
        },
        campaignContact: {
          contact: {
            OR: [
              { workEmail: email },
              { homeEmail: email },
              { enrichedEmail: email }
            ]
          }
        }
      },
      orderBy: { executedAt: 'desc' }
    });

    if (!progress) return null;
    return {
      id: progress.id,
      campaign_step_id: progress.campaignStepId
    };
  }

  static async findExecutedStepForReply(senderId: string, email: string, threadId: string | null, cleanRefIds: string[], workspaceId: string) {
    // 1. Thread ID matching
    if (threadId) {
      const p = await prisma.campaignContactProgress.findFirst({
        where: {
          workspaceId,
          status: 'executed',
          repliedAt: null,
          threadId,
          campaignStep: {
            configData: { path: ['sender_id'], equals: senderId }
          },
          campaignContact: {
            contact: {
              OR: [{ workEmail: email }, { homeEmail: email }, { enrichedEmail: email }]
            }
          }
        }
      });
      if (p) return { id: p.id };
    }

    // 2. References matching
    if (cleanRefIds && cleanRefIds.length > 0) {
      const p = await prisma.campaignContactProgress.findFirst({
        where: {
          workspaceId,
          status: 'executed',
          repliedAt: null,
          messageId: { in: cleanRefIds },
          campaignStep: {
            configData: { path: ['sender_id'], equals: senderId }
          },
          campaignContact: {
            contact: {
              OR: [{ workEmail: email }, { homeEmail: email }, { enrichedEmail: email }]
            }
          }
        }
      });
      if (p) return { id: p.id };
    }

    // 3. Heuristic matching (fallback)
    const p = await prisma.campaignContactProgress.findFirst({
      where: {
        workspaceId,
        status: 'executed',
        repliedAt: null,
        campaignStep: {
          configData: { path: ['sender_id'], equals: senderId }
        },
        campaignContact: {
          contact: {
            OR: [{ workEmail: email }, { homeEmail: email }, { enrichedEmail: email }]
          }
        }
      },
      orderBy: { executedAt: 'desc' }
    });

    if (!p) return null;
    return { id: p.id };
  }

  static async getUser(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId }
    });
  }

  static async penalizeEmailAccount(id: string) {
    return prisma.userEmailAccount.update({
      where: { id },
      data: {
        healthScore: { decrement: 10 }
      }
    });
  }

  static async penalizeLinkedInAccount(unipileAccountId: string) {
    return prisma.userLinkedInAccount.update({
      where: { unipileAccountId },
      data: {
        healthScore: { decrement: 5 }
      }
    });
  }

  static async getContactByEmail(email: string, workspaceId: string) {
    return prisma.contact.findFirst({
      where: {
        OR: [
          { workEmail: email },
          { enrichedEmail: email },
          { homeEmail: email }
        ],
        workspaceId
      }
    });
  }

  static async updateContactUnipileInfo(contactId: string, data: { unipileProviderId?: string | null; unipileChatId?: string | null }) {
    return prisma.contact.update({
      where: { id: contactId },
      data
    });
  }

  static async updateEmailAccountLastSent(id: string) {
    return prisma.userEmailAccount.update({
      where: { id },
      data: { lastSentAt: new Date() }
    });
  }

  static async updateEmailAccountTokens(id: string, accessToken: string | null, expiresAt: Date | null) {
    return prisma.userEmailAccount.update({
      where: { id },
      data: {
        accessToken,
        expiresAt
      }
    });
  }

  static async deactivateEmailAccount(id: string) {
    return prisma.userEmailAccount.update({
      where: { id },
      data: { isActive: false }
    });
  }

  static async getContactById(id: string, workspaceId: string) {
    return prisma.contact.findFirst({
      where: { id, workspaceId }
    });
  }

  static async getDefaultLinkedInAccount(userId: string, workspaceId: string) {
    return prisma.userLinkedInAccount.findFirst({
      where: { userId, workspaceId }
    });
  }

  static async updateContactConnectionStatus(id: string, status: string) {
    return prisma.contact.update({
      where: { id },
      data: { linkedinConnectionStatus: status }
    });
  }

  static async updateLinkedInAccountStatus(unipileAccountId: string, status: string) {
    return prisma.userLinkedInAccount.updateMany({
      where: { unipileAccountId },
      data: {
        status,
        lastVerifiedAt: status === 'connected' ? new Date() : undefined
      }
    });
  }

  static async getLocalLinkedInAccounts() {
    return prisma.userLinkedInAccount.findMany({
      select: { unipileAccountId: true }
    });
  }

  static async pokeNextStepForContact(progressId: string, workspaceId?: string) {
    const progress = await prisma.campaignContactProgress.findFirst({
      where: { id: progressId, ...(workspaceId && { workspaceId }) },
      select: { campaignContactId: true, workspaceId: true }
    });

    if (!progress?.campaignContactId) return;

    return prisma.campaignContactProgress.updateMany({
      where: {
        workspaceId: progress.workspaceId,
        campaignContactId: progress.campaignContactId,
        status: { in: ['pending', 'scheduled'] }
      },
      data: {
        scheduledAt: new Date()
      }
    });
  }

  static async accelerateConditionsByContactId(contactId: string, workspaceId: string) {
    const twoMinutesFromNow = new Date(Date.now() + 2 * 60 * 1000);
    return prisma.campaignContactProgress.updateMany({
      where: {
        workspaceId,
        status: { in: ['pending', 'scheduled'] },
        campaignContact: {
          contactId
        },
        campaignStep: {
          stepType: {
            category: 'Conditions'
          }
        }
      },
      data: {
        scheduledAt: twoMinutesFromNow
      }
    });
  }

  static async getContactsByUnipileInfo(chatId: string | null, providerId: string | null, workspaceId: string) {
    const filters = [];
    if (chatId) filters.push({ unipileChatId: chatId });
    if (providerId) filters.push({ unipileProviderId: providerId });
    if (filters.length === 0) return [];

    return prisma.contact.findMany({
      where: {
        workspaceId,
        OR: filters
      },
      select: { id: true }
    });
  }

  static async getWorkspaceIdByLinkedInUnipileAccountId(unipileAccountId: string) {
    const account = await prisma.userLinkedInAccount.findUnique({
      where: { unipileAccountId },
      select: { workspaceId: true }
    });
    return account?.workspaceId || null;
  }

  static async getActiveEmailAccountsForBounceCheck() {
    return prisma.userEmailAccount.findMany({
      where: { isActive: true, status: 'connected' }
    });
  }

  static async updateEmailAccountLastBounceCheck(id: string) {
    return prisma.userEmailAccount.update({
      where: { id },
      data: { lastBounceCheckAt: new Date() }
    });
  }

  static async updateOutlookAccountTokens(id: string, data: {
    accessToken: string | null;
    refreshToken: string | null;
    expiresAt: Date | null;
  }) {
    return prisma.userEmailAccount.update({
      where: { id },
      data
    });
  }

  static async findExecutedCampaignProgressForEmail(workspaceId: string, email: string) {
    return prisma.campaignContactProgress.findFirst({
      where: {
        workspaceId,
        status: 'executed',
        campaignContact: {
          contact: {
            workEmail: email
          }
        }
      },
      orderBy: { executedAt: 'desc' }
    });
  }

  static async updateCampaignProgressBounce(id: string, date: Date, reason: string) {
    return prisma.campaignContactProgress.update({
      where: { id },
      data: {
        status: 'failed',
        bouncedAt: date,
        bounceType: 'hard',
        errorLog: reason
      }
    });
  }

  static async findExecutedCampaignProgressForReply(params: {
    workspaceId: string;
    from: string;
    threadId?: string | null;
    cleanRefIds: string[];
  }) {
    return prisma.campaignContactProgress.findFirst({
      where: {
        workspaceId: params.workspaceId,
        status: 'executed',
        campaignContact: {
          contact: {
            workEmail: params.from
          }
        },
        OR: [
          params.threadId ? { threadId: params.threadId } : {},
          params.cleanRefIds.length > 0 ? { messageId: { in: params.cleanRefIds } } : {}
        ]
      }
    });
  }

  static async updateCampaignProgressReply(id: string, date: Date) {
    return prisma.campaignContactProgress.update({
      where: { id },
      data: {
        repliedAt: date,
        status: 'replied'
      }
    });
  }

  static async checkContactInCampaigns(workspaceId: string, linkedinUrl: string) {
    const count = await prisma.campaignContact.count({
      where: {
        workspaceId,
        contact: {
          linkedinUrl,
          deletedAt: null
        }
      }
    });
    return count > 0;
  }

  /**
   * Batch version: returns a Set of linkedinUrls already enrolled in any campaign.
   * Single DB query instead of N individual queries.
   */
  static async bulkCheckContactsInCampaigns(workspaceId: string, linkedinUrls: string[]): Promise<Set<string>> {
    if (linkedinUrls.length === 0) return new Set();
    const rows = await prisma.campaignContact.findMany({
      where: {
        workspaceId,
        contact: {
          linkedinUrl: { in: linkedinUrls },
          deletedAt: null
        }
      },
      select: { contact: { select: { linkedinUrl: true } } }
    });
    const result = new Set<string>();
    for (const row of rows) {
      if (row.contact?.linkedinUrl) result.add(row.contact.linkedinUrl);
    }
    return result;
  }

  static async getCampaignById(campaignId: string, workspaceId: string) {
    return prisma.campaign.findFirst({
      where: { id: campaignId, workspaceId, deletedAt: null },
      include: {
        folder: true,
        tagMappings: {
          include: {
            tag: true
          }
        },
        steps: {
          include: {
            stepType: true
          },
          orderBy: {
            stepOrder: 'asc'
          }
        }
      }
    });
  }

  static async getCampaignRecipients(params: {
    campaignId: string;
    workspaceId: string;
    page: number;
    limit: number;
    search: string;
    statusFilter?: string;
    sortBy?: string;
  }) {
    const skip = (params.page - 1) * params.limit;
    
    const where: any = {
      campaignId: params.campaignId,
      workspaceId: params.workspaceId,
      contact: {
        deletedAt: null
      }
    };

    if (params.statusFilter) {
      where.status = params.statusFilter;
    }

    if (params.search) {
      where.contact = {
        deletedAt: null,
        OR: [
          { firstName: { contains: params.search, mode: 'insensitive' } },
          { lastName: { contains: params.search, mode: 'insensitive' } },
          { workEmail: { contains: params.search, mode: 'insensitive' } },
          { linkedinUrl: { contains: params.search, mode: 'insensitive' } }
        ]
      };
    }

    const orderBy: any = {};
    if (params.sortBy === 'name') {
      orderBy.contact = { firstName: 'asc' };
    } else {
      orderBy.createdAt = 'desc';
    }

    const [items, total] = await Promise.all([
      prisma.campaignContact.findMany({
        where,
        skip,
        take: params.limit,
        orderBy,
        include: {
          campaign: true,
          contact: true,
          progressRecords: {
            include: {
              campaignStep: {
                include: {
                  stepType: true
                }
              }
            }
          }
        }
      }),
      prisma.campaignContact.count({ where })
    ]);

    return { items, total };
  }

  static async getCampaignTimeline(params: {
    campaignId: string;
    workspaceId: string;
    page: number;
    limit: number;
    statusFilter?: string;
  }) {
    const skip = (params.page - 1) * params.limit;
    
    const where: any = {
      workspaceId: params.workspaceId,
      campaignContact: {
        campaignId: params.campaignId
      }
    };

    if (params.statusFilter && params.statusFilter !== 'all') {
      where.status = params.statusFilter;
    }

    const [items, total] = await Promise.all([
      prisma.campaignContactProgress.findMany({
        where,
        skip,
        take: params.limit,
        orderBy: { executedAt: 'desc' },
        include: {
          campaignContact: {
            include: {
              contact: true
            }
          },
          campaignStep: {
            include: {
              stepType: true
            }
          }
        }
      }),
      prisma.campaignContactProgress.count({ where })
    ]);

    return { items, total };
  }

  static async getRawCampaignProgressStats(campaignId: string, workspaceId: string) {
    const progress = await prisma.campaignContactProgress.findMany({
      where: {
        workspaceId,
        campaignContact: {
          campaignId
        }
      },
      include: {
        campaignStep: {
          include: {
            stepType: true
          }
        }
      }
    });

    return progress;
  }

  static async getCampaignStatsAggregated(params: {
    workspaceId: string;
    userId: string;
    channelType?: string;
    range: string;
  }) {
    const now = new Date();
    let startDate = new Date();

    if (params.range === '7d') {
      startDate.setDate(now.getDate() - 7);
    } else if (params.range === '14d') {
      startDate.setDate(now.getDate() - 14);
    } else if (params.range === '30d') {
      startDate.setDate(now.getDate() - 30);
    }

    const whereClause: any = {
      workspaceId: params.workspaceId,
      campaignContact: {
        campaign: {
          userId: params.userId,
          deletedAt: null,
          ...(params.channelType && { channelType: params.channelType })
        }
      },
      OR: [
        { executedAt: { gte: startDate } },
        { bouncedAt: { gte: startDate } }
      ]
    };

    const progressRecords = await prisma.campaignContactProgress.findMany({
      where: whereClause,
      include: {
        campaignStep: {
          include: {
            stepType: true
          }
        }
      }
    });

    let sent = 0;
    let opened = 0;
    let replied = 0;
    let bounced = 0;
    let failed = 0;
    let unsubscribed = 0;

    for (const record of progressRecords) {
      const isEmail = record.campaignStep.stepType.category === 'Email';
      const isLinkedIn = record.campaignStep.stepType.category === 'LinkedIn';

      if (record.status === 'executed' || record.bouncedAt) {
        sent++;
      }
      if (record.openCount > 0 || record.repliedAt) {
        opened++;
      }
      if (record.repliedAt) {
        replied++;
      }
      if (record.bouncedAt) {
        bounced++;
      }
      if (record.status === 'failed' && !record.bouncedAt) {
        failed++;
      }
      if (record.unsubscribedAt) {
        unsubscribed++;
      }
    }

    const openRate = sent > 0 ? (opened / sent) * 100 : 0;
    const replyRate = sent > 0 ? (replied / sent) * 100 : 0;
    const bounceRate = sent > 0 ? (bounced / sent) * 100 : 0;

    return {
      sent,
      opened,
      openRate,
      replied,
      replyRate,
      bounced,
      bounceRate,
      failed,
      unsubscribed
    };
  }

  static async getCampaignEnrolledCount(campaignId: string, workspaceId: string) {
    return prisma.campaignContact.count({
      where: { campaignId, workspaceId }
    });
  }
}

