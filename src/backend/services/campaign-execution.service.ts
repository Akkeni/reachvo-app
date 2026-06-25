import { CampaignModel } from '../models/campaign.model';
import { UnipileService } from './unipile.service';
import { decrypt } from '@/lib/utils/crypto';
import { callFastAPI } from '@/lib/internal-api/client';
import nodemailer from 'nodemailer';
import { google } from 'googleapis';

const MICROSOFT_GRAPH_URL = 'https://graph.microsoft.com/v1.0';
const MICROSOFT_AUTH_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';

export class CampaignExecutionService {
  private batchLimit = 20;
  private lastAccountActivity: Record<string, Date> = {};

  async processAll() {
    this.lastAccountActivity = {};
    await this.processNextBatch();
  }

  async processNextBatch() {
    try {
      const entries = await CampaignModel.getPendingProgressEntries(this.batchLimit);
      if (entries.length === 0) return;

      for (const entry of entries) {
        if (!this.isWithinSchedule(entry)) {
          const nextSlot = this.getNextValidSlot(new Date(), entry);
          await CampaignModel.updateProgressStatus(entry.id, {
            scheduled_at: nextSlot,
            status: 'scheduled'
          });
          continue;
        }

        try {
          await this.executeStep(entry);
        } catch (stepError) {
          console.error(`[CampaignExecutionService] Error executing step ${entry.id}:`, stepError);
        }
      }
    } catch (error) {
      console.error('[CampaignExecutionService] Batch processing error:', error);
    }
  }

  private isWithinSchedule(entry: any) {
    if (!entry.schedule_id) return true;

    const timezone = entry.schedule_timezone || 'UTC';
    
    // Parse working days
    const workingDays = (entry.working_days || '1,2,3,4,5').split(',').map(Number);
    const now = new Date();
    
    // Simple timezone conversion / UTC alignment
    const currentDay = now.getUTCDay();
    if (!workingDays.includes(currentDay)) return false;

    // Check working hours
    const startHour = parseInt((entry.start_time || '09:00:00').split(':')[0]);
    const endHour = parseInt((entry.end_time || '17:00:00').split(':')[0]);
    const currentHour = now.getUTCHours();

    if (currentHour < startHour || currentHour >= endHour) return false;

    return true;
  }

  private getNextValidSlot(startTime: Date, entry: any) {
    if (!entry.schedule_id) return startTime;

    const workingDays = (entry.working_days || '1,2,3,4,5').split(',').map(Number);
    const startHour = parseInt((entry.start_time || '09:00:00').split(':')[0]);
    const endHour = parseInt((entry.end_time || '17:00:00').split(':')[0]);

    const current = new Date(startTime);
    let attempts = 0;

    while (attempts < 5000) {
      attempts++;
      const currentDay = current.getUTCDay();

      if (!workingDays.includes(currentDay)) {
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(startHour, 0, 0, 0);
        continue;
      }

      const currentHour = current.getUTCHours();

      if (currentHour < startHour) {
        current.setUTCHours(startHour, 0, 0, 0);
        continue;
      }

      if (currentHour >= endHour) {
        current.setUTCDate(current.getUTCDate() + 1);
        current.setUTCHours(startHour, 0, 0, 0);
        continue;
      }

      return current;
    }

    return startTime;
  }

  private calculateJitteredDelay(baseMinutes: number) {
    const jitterPercent = 0.1 + (Math.random() * 0.2);
    const jitterMinutes = Math.floor(baseMinutes * jitterPercent);
    return baseMinutes + jitterMinutes;
  }

  private async getAccountThrottle(accountId: string, campaignId: string, intervalMinutes: number = 20, providerType: string = 'linkedin') {
    let maxWait = 0;

    const globalLastAt = await CampaignModel.getAccountLastActivityTime(accountId, providerType);
    if (globalLastAt) {
      const globalDiff = Math.floor((Date.now() - new Date(globalLastAt).getTime()) / (1000 * 60));
      if (globalDiff < 1) {
        maxWait = Math.max(maxWait, 1);
      }
    }

    const memoryLast = this.lastAccountActivity[`${providerType}_${accountId}_${campaignId}`];
    const dbLast = await CampaignModel.getLastSentTimeForCampaignAccount(campaignId, accountId, providerType);
    
    let lastActivityAt = dbLast;
    if (memoryLast && (!lastActivityAt || new Date(memoryLast) > new Date(lastActivityAt))) {
      lastActivityAt = memoryLast;
    }

    if (lastActivityAt) {
      const campaignDiff = Math.floor((Date.now() - new Date(lastActivityAt).getTime()) / (1000 * 60));
      if (campaignDiff < intervalMinutes) {
        maxWait = Math.max(maxWait, intervalMinutes - campaignDiff);
      }
    }

    return maxWait;
  }

  private getEffectiveLimit(account: any, userDailyLimit: number, type: string = 'email') {
    const { healthScore, isWarmup, warmupStartedAt, inviteRampUpPerDay, maxInvitesPer24h } = account;

    if (isWarmup && warmupStartedAt) {
      const daysElapsed = Math.floor((Date.now() - new Date(warmupStartedAt).getTime()) / (1000 * 60 * 60 * 24));
      let warmupFactor;

      if (type === 'email') {
        const warmupCap = 10 + (daysElapsed * 5);
        const target = account.dailyLimit || 40;
        warmupFactor = Math.min(1, warmupCap / target);
      } else {
        const rampUp = inviteRampUpPerDay || 2;
        const targetInvites = maxInvitesPer24h || 20;
        const currentInviteCap = rampUp + (daysElapsed * rampUp);
        warmupFactor = Math.min(1, currentInviteCap / targetInvites);
      }

      const effectiveWarmupLimit = Math.max(1, Math.floor(userDailyLimit * warmupFactor));
      const scaleFactor = (healthScore ?? 100) / 100;
      return Math.max(1, Math.floor(effectiveWarmupLimit * scaleFactor));
    }

    const scaleFactor = (healthScore ?? 100) / 100;
    return Math.max(1, Math.floor(userDailyLimit * scaleFactor));
  }

  async executeStep(entry: any) {
    try {
      if (entry.config_data && typeof entry.config_data === 'string') {
        try {
          entry.config_data = JSON.parse(entry.config_data);
        } catch {
          // Keep string if not parseable
        }
      }

      const LINKEDIN_ACTION_TYPES = [
        'linkedin_message', 'linkedin_invitation', 'linkedin_follow',
        'linkedin_profile_visit', 'linkedin_post_reaction', 'linkedin_post_comment',
        'linkedin_endorse_skills', 'linkedin_withdraw_invitation',
        'linkedin_inmail', 'linkedin_sales_nav_message'
      ];

      const isLinkedInAction = LINKEDIN_ACTION_TYPES.includes(entry.type_name) ||
                               entry.type_name === 'has_linkedin_url' ||
                               entry.type_name === 'is_first_degree' ||
                               entry.type_name === 'linkedin_message_replied' ||
                               entry.type_name === 'linkedin_accepted' ||
                               entry.type_name === 'linkedin_message_opened';

      if (isLinkedInAction) {
        const user = await CampaignModel.getUser(entry.user_id);
        const hasPremiumUpgrade = (user as any)?.hasPremiumUpgrade ?? true;
        if (!hasPremiumUpgrade) {
          throw new Error('Premium Upgrade Add-on is required for this action');
        }
      }

      let processed: any = true;
      let conditionResult: string | null = null;

      if (entry.type_name === 'email') {
        processed = await this.handleEmailStep(entry);
      } else if (entry.category === 'Conditions') {
        conditionResult = await this.evaluateCondition(entry);
        if (conditionResult === null) {
          const delayDate = new Date();
          delayDate.setHours(delayDate.getHours() + 1);
          await CampaignModel.updateProgressStatus(entry.id, {
            scheduled_at: delayDate
          });
          return;
        }
        processed = true;
      } else if (LINKEDIN_ACTION_TYPES.includes(entry.type_name)) {
        processed = await this.handleLinkedInStep(entry);
      } else if (entry.category === 'Manual execution' || entry.type_name === 'call' || entry.type_name === 'task') {
        await CampaignModel.updateProgressStatus(entry.id, {
          status: 'waiting_manual',
          error_log: 'Manual execution required'
        });
        processed = false;
      }

      if (processed) {
        const isSkipped = processed && typeof processed === 'object' && processed.skipped;
        const status = isSkipped ? 'skipped' : 'executed';
        const errorLog = isSkipped ? (processed.message || 'Skipped') : conditionResult;

        await CampaignModel.updateProgressStatus(entry.id, {
          status: status,
          executed_at: new Date(),
          error_log: errorLog
        });

        const config = entry.config_data || {};
        const accountId = config.sender_id;
        if (accountId) {
          const providerType = entry.type_name === 'email' ? 'email' : 'linkedin';
          this.lastAccountActivity[`${providerType}_${accountId}_${entry.campaign_id}`] = new Date();
        }

        await this.scheduleNextStep(entry, conditionResult);
      }
    } catch (error: any) {
      console.error(`[CampaignExecutionService] Error executing step ${entry.id}:`, error);

      const isTechnicalError =
        error.message.includes('Authentication failed') ||
        error.message.includes('invalid_grant') ||
        error.message.includes('No sender account') ||
        error.message.includes('Daily limit reached') ||
        error.message.includes('Throttle') ||
        error.message.includes('Premium Add-on is required');

      let isHardBounce = false;

      if (isTechnicalError) {
        await CampaignModel.updateProgressStatus(entry.id, {
          status: 'failed',
          error_log: error.message,
          executed_at: new Date()
        });
      } else {
        let bounceType = 'soft';
        const hardBounceErrors = ['recipient', 'not found', 'invalid', 'rejected', 'address', '550', '5.1.1', 'does not exist'];
        if (hardBounceErrors.some(errorSnippet => error.message.toLowerCase().includes(errorSnippet))) {
          bounceType = 'hard';
          isHardBounce = true;
        }

        await CampaignModel.updateProgressStatus(entry.id, {
          status: 'failed',
          error_log: error.message,
          bounce_type: bounceType,
          bounced_at: new Date(),
          executed_at: new Date()
        });

        if (bounceType === 'hard') {
          const config = entry.config_data || {};
          const senderId = config.sender_id;
          if (senderId) {
            await CampaignModel.penalizeEmailAccount(senderId);
          }
        }
      }

      await CampaignModel.updateCampaignContactStatus(entry.campaign_contact_id, isHardBounce ? 'bounced' : 'completed');

      const isCompleted = await CampaignModel.checkCampaignCompletion(entry.campaign_id);
      if (isCompleted) {
        await CampaignModel.updateCampaign(entry.campaign_id, entry.workspaceId, { status: 'completed' });
      }
    }
  }

  private async evaluateCondition(entry: any) {
    const contactId = entry.contact_id;
    const campaignId = entry.campaign_id;

    if (entry.type_name === 'has_email') {
      return (entry.work_email || entry.enriched_email || entry.home_email) ? 'yes' : 'no';
    }

    if (entry.type_name === 'has_linkedin_url') {
      return entry.linkedin_url ? 'yes' : 'no';
    }

    if (entry.type_name === 'has_phone') {
      const contact = await CampaignModel.getContactById(contactId, entry.workspaceId);
      return contact?.primaryPhoneNumber ? 'yes' : 'no';
    }

    if (entry.type_name === 'custom_condition') {
      const config = entry.config_data || {};
      const field = config.field;
      const operator = config.operator;
      const value = config.value;

      if (!field || !operator) return 'no';
      const contact = await CampaignModel.getContactById(contactId, entry.workspaceId);
      if (!contact) return 'no';
      
      const cVal = String((contact as any)[field] || "").toLowerCase().trim();
      const tVal = String(value || "").toLowerCase().trim();

      switch (operator) {
        case 'equal': return cVal === tVal ? 'yes' : 'no';
        case 'not_equal': return cVal !== tVal ? 'yes' : 'no';
        case 'contains': return cVal.includes(tVal) ? 'yes' : 'no';
        case 'empty': return (!cVal || cVal === '') ? 'yes' : 'no';
        case 'not_empty': return (cVal && cVal !== '') ? 'yes' : 'no';
        default: return 'no';
      }
    }

    let satisfied = false;

    if (entry.type_name === 'opened_email') {
      const count = await CampaignModel.getCampaignOpenCount(campaignId, contactId);
      satisfied = count > 0;
    } else if (entry.type_name === 'clicked_link') {
      const count = await CampaignModel.getCampaignClickCount(campaignId, contactId);
      satisfied = count > 0;
    } else if (entry.type_name === 'unsubscribed') {
      satisfied = await CampaignModel.getCampaignContactUnsubscribeStatus(entry.campaign_contact_id);
    } else if (entry.type_name === 'is_first_degree') {
      let isFirstDegree = (entry.linkedin_connection_status === 'connected');
      if (!isFirstDegree && entry.linkedin_url) {
        try {
          const config = entry.config_data || {};
          let senderAccountId = config.sender_id;
          if (!senderAccountId) {
            const defaultAccount = await CampaignModel.getDefaultLinkedInAccount(entry.user_id, entry.workspaceId);
            senderAccountId = defaultAccount?.unipileAccountId;
          }
          if (senderAccountId) {
            isFirstDegree = await UnipileService.isFirstDegreeConnection(senderAccountId, entry.linkedin_url);
            if (isFirstDegree) {
              await CampaignModel.updateContactConnectionStatus(entry.contact_id, 'connected');
            }
          }
        } catch (err: any) {
          console.error(`[CampaignExecutionService] Connection degree check failed: ${err.message}`);
        }
      }
      return isFirstDegree ? 'yes' : 'no';
    } else if (entry.type_name === 'linkedin_accepted') {
      satisfied = (entry.linkedin_connection_status === 'connected');
    } else if (entry.type_name === 'linkedin_message_opened') {
      satisfied = !!entry.opened_at || !!entry.replied_at;
    } else if (entry.type_name === 'linkedin_message_replied') {
      satisfied = !!entry.replied_at;
    } else if (entry.type_name === 'call_status') {
      const lastCall = await CampaignModel.getLastCallStatusForContact(entry.campaign_contact_id);
      if (lastCall) {
        const config = entry.config_data || {};
        satisfied = lastCall.call_status === config.value;
      }
    }

    if (satisfied) return 'yes';

    const config = entry.config_data || {};
    const timeoutDays = config.wait_days || 2;
    const scheduledAt = new Date(entry.scheduled_at);
    const timeoutTime = scheduledAt.getTime() + (timeoutDays * 24 * 60 * 60 * 1000);

    if (Date.now() > timeoutTime) {
      return 'no';
    }

    return null;
  }

  private async handleEmailStep(entry: any) {
    const config = entry.config_data || {};
    const senderAccountId = config.sender_id;

    if (!senderAccountId) {
      throw new Error("No sender account selected for this step");
    }

    const account = await CampaignModel.getEmailAccountById(senderAccountId);
    if (!account) {
      throw new Error(`Sender account ${senderAccountId} not found`);
    }

    if (!account.isActive) {
      throw new Error(`Account ${account.email} is INACTIVE. All sending halted.`);
    }

    if (account.healthStatus === 'restricted' && account.reputationDegraded) {
      throw new Error(`Account ${account.email} is RESTRICTED due to degraded reputation. All sending halted.`);
    }

    const dailySentCount = await CampaignModel.getDailySentCount(senderAccountId);
    const effectiveLimit = this.getEffectiveLimit(account, account.dailyLimit, 'email');

    if (dailySentCount >= effectiveLimit) {
      const nextDay = new Date();
      nextDay.setDate(nextDay.getDate() + 1);
      nextDay.setHours(9, 0, 0, 0);

      await CampaignModel.updateProgressStatus(entry.id, {
        scheduled_at: nextDay,
        status: 'scheduled',
        error_log: `Daily limit reached (${effectiveLimit}).`
      });
      return false;
    }

    const throttleMinutes = this.calculateJitteredDelay(entry.schedule_interval || 5);
    const waitMinutes = await this.getAccountThrottle(senderAccountId, entry.campaign_id, throttleMinutes, 'email');

    if (waitMinutes > 0) {
      const throttleDate = new Date();
      throttleDate.setMinutes(throttleDate.getMinutes() + waitMinutes);
      await CampaignModel.updateProgressStatus(entry.id, {
        scheduled_at: throttleDate
      });
      return false;
    }

    try {
      const sendResult = await this.sendEmail(entry, account, config);

      this.lastAccountActivity[`email_${senderAccountId}_${entry.campaign_id}`] = new Date();
      await CampaignModel.updateEmailAccountLastSent(account.id);

      if (sendResult?.messageId || sendResult?.threadId) {
        const cleanMessageId = sendResult.messageId ? sendResult.messageId.replace(/[<>]/g, '').trim() : null;
        await CampaignModel.updateProgressStatus(entry.id, {
          message_id: cleanMessageId,
          thread_id: sendResult.threadId || null
        });
      }

      return true;
    } catch (error) {
      console.error(`[CampaignExecutionService] Email send failed:`, error);
      throw error;
    }
  }

  private async sendEmail(entry: any, account: any, config: any) {
    const fromName = config.sender_name || account.senderName || account.displayName;
    const recipientEmail = entry.work_email || entry.enriched_email || entry.home_email;

    const contact = await CampaignModel.getContactByEmail(recipientEmail, entry.workspaceId);
    const contactData = contact || entry;

    const mailOptions: any = {
      from: `"${fromName}" <${account.email}>`,
      to: recipientEmail,
      subject: this.replacePlaceholders(config.subject, contactData),
      html: this.normalizeEmailHtml(
        this.appendTrackingPixel(
          this.appendUnsubscribeLink(
            this.wrapLinksForTracking(
              this.replacePlaceholders(config.body, contactData),
              entry.id
            ),
            entry.id
          ),
          entry.id
        )
      )
    };

    const { html: processedHtml, attachments: inlineAttachments } = this.processBase64Images(mailOptions.html);
    mailOptions.html = processedHtml;

    const allAttachments = [...inlineAttachments];
    if (config.attachments && Array.isArray(config.attachments)) {
      for (const att of config.attachments) {
        if (att.data && att.data.includes(';base64,')) {
          const parts = att.data.split(';base64,');
          const base64Data = parts[1];
          const mimeType = parts[0].split(':')[1] || att.type || 'application/octet-stream';
          
          allAttachments.push({
            filename: att.name,
            content: Buffer.from(base64Data, 'base64'),
            contentType: mimeType
          });
        }
      }
    }

    if (allAttachments.length > 0) {
      mailOptions.attachments = allAttachments;
    }

    if (account.provider === 'smtp_imap') {
      const decryptedPassword = account.smtpPassword ? decrypt(account.smtpPassword, account.encryptionKeyId) : '';
      const transporter = nodemailer.createTransport({
        host: account.smtpHost,
        port: account.smtpPort,
        secure: !!account.smtpSsl,
        tls: { rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true },
        auth: {
          user: account.smtpLogin,
          pass: decryptedPassword
        }
      });

      const info = await transporter.sendMail(mailOptions);
      return { messageId: info.messageId || null, threadId: null };
    }
    else if (account.provider === 'gmail') {
      const decryptedAccessToken = account.accessToken ? decrypt(account.accessToken, account.encryptionKeyId) : '';
      const decryptedRefreshToken = account.refreshToken ? decrypt(account.refreshToken, account.encryptionKeyId) : '';

      const oauth2Client = new google.auth.OAuth2(
        process.env.GoogleClientId,
        process.env.GoogleClientSecret,
        process.env.GOOGLE_REDIRECT_CRM_URI
      );

      oauth2Client.setCredentials({
        access_token: decryptedAccessToken,
        refresh_token: decryptedRefreshToken,
        expiry_date: account.expiresAt ? new Date(account.expiresAt).getTime() : null
      });

      if (!account.expiresAt || new Date(account.expiresAt) <= new Date()) {
        try {
          const { credentials } = await oauth2Client.refreshAccessToken();
          await CampaignModel.updateEmailAccountTokens(account.id, credentials.access_token || null, credentials.expiry_date ? new Date(credentials.expiry_date) : null);
          oauth2Client.setCredentials(credentials);
        } catch (error: any) {
          if (error.message?.includes('invalid_grant')) {
            await CampaignModel.deactivateEmailAccount(account.id);
            throw new Error(`Authentication failed for ${account.email}. Please re-connect.`);
          }
          throw error;
        }
      }

      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
      const raw = await this.makeRawEmail(mailOptions);
      const response = await gmail.users.messages.send({
        userId: 'me',
        requestBody: { raw }
      });

      return { messageId: response.data.id || null, threadId: response.data.threadId || null };
    }
    else if (account.provider === 'outlook') {
      const decryptedAccessToken = account.accessToken ? decrypt(account.accessToken, account.encryptionKeyId) : '';
      const decryptedRefreshToken = account.refreshToken ? decrypt(account.refreshToken, account.encryptionKeyId) : '';

      let accessToken = decryptedAccessToken;
      if (!account.expiresAt || new Date(account.expiresAt) <= new Date()) {
        try {
          const response = await fetch(MICROSOFT_AUTH_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: process.env.MicrosoftClientId || '',
              client_secret: process.env.MicrosoftClientSecret || '',
              refresh_token: decryptedRefreshToken,
              grant_type: 'refresh_token',
            }),
          });
          const tokens: any = await response.json();
          if (tokens.error) {
            if (tokens.error === 'invalid_grant') {
              await CampaignModel.deactivateEmailAccount(account.id);
              throw new Error(`Authentication failed for ${account.email}. Please re-connect.`);
            }
            throw new Error(`Outlook refresh failed: ${tokens.error_description}`);
          }

          accessToken = tokens.access_token;
          await CampaignModel.updateEmailAccountTokens(account.id, tokens.access_token || null, new Date(Date.now() + tokens.expires_in * 1000));
        } catch (error) {
          throw error;
        }
      }

      const requestBody: any = {
        message: {
          subject: mailOptions.subject,
          body: { contentType: 'HTML', content: mailOptions.html },
          toRecipients: [{ emailAddress: { address: mailOptions.to } }]
        }
      };

      if (mailOptions.attachments && mailOptions.attachments.length > 0) {
        requestBody.message.attachments = mailOptions.attachments.map((att: any) => {
          const mapped: any = {
            '@odata.type': '#microsoft.graph.fileAttachment',
            name: att.filename,
            contentType: att.contentType,
            contentBytes: att.content.toString('base64')
          };
          if (att.cid) {
            mapped.isInline = true;
            mapped.contentId = att.cid;
          } else {
            mapped.isInline = false;
          }
          return mapped;
        });
      }

      const createRes = await fetch(`${MICROSOFT_GRAPH_URL}/me/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody.message)
      });

      if (!createRes.ok) {
        const error = await createRes.json();
        throw new Error(`Outlook draft creation failed: ${error.message || 'Unknown error'}`);
      }

      const draft: any = await createRes.json();

      const sendRes = await fetch(`${MICROSOFT_GRAPH_URL}/me/messages/${draft.id}/send`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      });

      if (!sendRes.ok) {
        await fetch(`${MICROSOFT_GRAPH_URL}/me/messages/${draft.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${accessToken}` }
        }).catch(() => {});

        throw new Error(`Outlook send failed`);
      }

      return { messageId: draft.id || null, threadId: draft.conversationId || null };
    }

    throw new Error(`Unsupported provider: ${account.provider}`);
  }

  private async handleLinkedInStep(entry: any) {
    const config = entry.config_data || {};
    const unipileAccountId = config.sender_id;

    if (!unipileAccountId) {
      throw new Error("No LinkedIn sender account selected for this step");
    }

    const contact = await CampaignModel.getContactById(entry.contact_id, entry.workspaceId);
    const contactData = contact || entry;

    if (!contactData.linkedinUrl) {
      throw new Error("Contact does not have a LinkedIn URL");
    }

    const linkedinAccount = await CampaignModel.getLinkedInAccountByUnipileId(unipileAccountId);
    if (linkedinAccount) {
      const throttleMinutes = this.calculateJitteredDelay(entry.schedule_interval || 5);
      const waitMinutes = await this.getAccountThrottle(unipileAccountId, entry.campaign_id, throttleMinutes, 'linkedin');
      
      if (waitMinutes > 0) {
        const throttleDate = new Date();
        throttleDate.setMinutes(throttleDate.getMinutes() + waitMinutes);
        await CampaignModel.updateProgressStatus(entry.id, {
          scheduled_at: throttleDate
        });
        return false;
      }

      if (linkedinAccount.healthStatus === 'restricted' || linkedinAccount.status !== 'connected') {
        throw new Error(`LinkedIn account is ${linkedinAccount.healthStatus === 'restricted' ? 'RESTRICTED' : 'DISCONNECTED'}. Action aborted.`);
      }

      const limitMap: Record<string, string> = {
        'linkedin_message': 'maxMessagesPer24h',
        'linkedin_invitation': 'maxInvitesPer24h',
        'linkedin_follow': 'maxFollowsPer24h',
        'linkedin_profile_visit': 'maxVisitsPer24h',
        'linkedin_post_reaction': 'maxLikesPer24h',
        'linkedin_post_comment': 'maxPostCommentsPer24h',
        'linkedin_endorse_skills': 'maxEndorsementsPer24h',
        'linkedin_withdraw_invitation': 'maxWithdrawalsPer24h',
        'linkedin_inmail': 'maxInmailsPer24h',
        'linkedin_sales_nav_message': 'maxSalesNavMessagesPer24h'
      };

      const limitField = limitMap[entry.type_name];
      if (limitField) {
        const baseLimit = (linkedinAccount as any)[limitField] || 30;
        const effectiveLimit = this.getEffectiveLimit(linkedinAccount, baseLimit, entry.type_name);
        const currentCount = await CampaignModel.getLinkedInDailyActionCount(unipileAccountId, entry.type_name);

        if (currentCount >= effectiveLimit) {
          const delayDate = new Date();
          delayDate.setDate(delayDate.getDate() + 1);
          delayDate.setHours(9, 0, 0, 0);

          await CampaignModel.updateProgressStatus(entry.id, {
            scheduled_at: delayDate,
            error_log: `Daily limit reached (${effectiveLimit}).`
          });
          return false;
        }
      }
    }

    let result: any;
    const params: any = {
      accountId: unipileAccountId,
      profileUrl: contactData.linkedinUrl,
      providerId: contactData.unipileProviderId
    };

    if (entry.type_name === 'linkedin_message') {
      params.text = this.wrapLinksForTracking(
        this.replacePlaceholders(config.message, contactData),
        entry.id
      );
      params.chatId = contactData.unipileChatId;
      result = await UnipileService.sendMessage(params);
    } else if (entry.type_name === 'linkedin_invitation') {
      if (config.include_note !== false) {
        params.message = this.wrapLinksForTracking(
          this.replacePlaceholders(config.message, contactData),
          entry.id
        );
      }
      result = await UnipileService.sendInvitation(params);
    } else if (entry.type_name === 'linkedin_follow') {
      result = await UnipileService.followProfile(params);
    } else if (entry.type_name === 'linkedin_profile_visit') {
      result = await UnipileService.visitProfile(params);
    } else if (entry.type_name === 'linkedin_post_reaction') {
      if (!params.providerId) {
        const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
        const profileData: any = await UnipileService.getLinkedinProfileData(params.accountId, profileSlug);
        params.providerId = profileData?.id;
      }
      if (!params.providerId) {
        return { skipped: true, message: 'Skipped: Could not resolve LinkedIn URN URN to fetch posts.' };
      }
      const post = await UnipileService.getRecentPost({ accountId: params.accountId, providerId: params.providerId });
      if (!post || !post.id) {
        return { skipped: true, message: 'Skipped: Contact has no recent posts to react to.' };
      }
      result = await UnipileService.reactToPost({ accountId: params.accountId, postId: post.id, reactionType: config.reaction_type || 'LIKE' });
    } else if (entry.type_name === 'linkedin_post_comment') {
      if (!params.providerId) {
        const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
        const profileData: any = await UnipileService.getLinkedinProfileData(params.accountId, profileSlug);
        params.providerId = profileData?.id;
      }
      if (!params.providerId) {
        return { skipped: true, message: 'Skipped: Could not resolve LinkedIn URN URN to fetch posts.' };
      }
      const post = await UnipileService.getRecentPost({ accountId: params.accountId, providerId: params.providerId });
      if (!post || !post.id) {
        return { skipped: true, message: 'Skipped: Contact has no recent posts to comment on.' };
      }
      const instructions = this.replacePlaceholders(config.comment_instructions || '', contactData);

      const generatedComment = await callFastAPI<string>('/internal/linkedin/generate-comment', {
        postText: post.text || '',
        instructions,
        contactData
      });

      result = await UnipileService.commentOnPost({ accountId: params.accountId, postId: post.id, text: generatedComment });
    } else if (entry.type_name === 'linkedin_endorse_skills') {
      if (!params.providerId) {
        const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
        const profileData: any = await UnipileService.getLinkedinProfileData(params.accountId, profileSlug);
        params.providerId = profileData?.id;
      }
      if (!params.providerId) {
        return { skipped: true, message: 'Skipped: Could not resolve LinkedIn provider_id to fetch skills.' };
      }
      const profile: any = await UnipileService.getLinkedinProfileData(params.accountId, params.providerId, {
        with_sections: ['linkedin_skills']
      });

      const skills = profile?.specifics?.skills || [];
      if (skills.length === 0) {
        return { skipped: true, message: 'Skipped: Contact has no skills list to endorse.' };
      }

      let targetSkill = null;
      if (config.skill_name) {
        targetSkill = skills.find((s: any) => s.name?.toLowerCase().includes(config.skill_name.toLowerCase()));
      }
      if (!targetSkill) {
        targetSkill = skills[0];
      }

      const skillId = targetSkill?.endorsement_id;
      if (!skillId) {
        return { skipped: true, message: `Skipped: Could not determine endorsement ID for skill.` };
      }

      result = await UnipileService.endorseSkill({
        accountId: params.accountId,
        memberId: params.providerId,
        skillId: skillId
      });
    } else if (entry.type_name === 'linkedin_withdraw_invitation') {
      if (!params.providerId) {
        const profileSlug = params.profileUrl.split('/in/').pop()?.replace(/\/$/, '') || '';
        const profileData: any = await UnipileService.getLinkedinProfileData(params.accountId, profileSlug);
        params.providerId = profileData?.id;
      }
      if (!params.providerId) {
        return { skipped: true, message: 'Skipped: Could not resolve LinkedIn provider_id to withdraw invitation.' };
      }
      result = await UnipileService.withdrawInvitation({ accountId: params.accountId, providerId: params.providerId });
    } else if (entry.type_name === 'linkedin_inmail') {
      params.subject = this.replacePlaceholders(config.subject || 'Hello', contactData);
      params.text = this.wrapLinksForTracking(
        this.replacePlaceholders(config.message, contactData),
        entry.id
      );
      result = await UnipileService.sendInMail(params);
    } else if (entry.type_name === 'linkedin_sales_nav_message') {
      params.text = this.wrapLinksForTracking(
        this.replacePlaceholders(config.message, contactData),
        entry.id
      );
      result = await UnipileService.sendSalesNavMessage(params);
    }

    if (result?.skipped) {
      return result;
    }

    if (!result || !result.success) {
      await CampaignModel.penalizeLinkedInAccount(unipileAccountId);
      throw new Error(result?.error?.message || 'LinkedIn operation failed');
    }

    const updateData: any = {};
    if (result.provider_id && result.provider_id !== contactData.unipileProviderId) {
      updateData.unipileProviderId = result.provider_id;
    }
    if (result.chat_id && result.chat_id !== contactData.unipileChatId) {
      updateData.unipileChatId = result.chat_id;
    }

    if (Object.keys(updateData).length > 0) {
      await CampaignModel.updateContactUnipileInfo(contactData.id, updateData);
    }

    return result;
  }

  private async scheduleNextStep(entry: any, conditionResult: string | null = null) {
    const nextStep = await CampaignModel.getNextStepInSequence(entry.campaign_id, entry.campaign_step_id, conditionResult || 'main');

    if (nextStep) {
      const delayTime = nextStep.delayTime || 0;
      const delayUnit = nextStep.delayUnit || 'days';
      
      let scheduledAt;
      if (delayUnit === 'minutes' || delayUnit === 'minute') {
        const jitteredDelay = this.calculateJitteredDelay(delayTime);
        const scheduledDate = new Date();
        scheduledDate.setMinutes(scheduledDate.getMinutes() + jitteredDelay);
        scheduledAt = scheduledDate;
      } else {
        const scheduledDate = new Date();
        if (delayUnit === 'hours' || delayUnit === 'hour') {
          scheduledDate.setHours(scheduledDate.getHours() + delayTime);
        } else {
          scheduledDate.setDate(scheduledDate.getDate() + delayTime);
        }
        scheduledAt = scheduledDate;
      }

      await CampaignModel.createProgressEntry(entry.campaign_contact_id, nextStep.id, scheduledAt, entry.workspaceId);
    } else {
      await CampaignModel.updateCampaignContactStatus(entry.campaign_contact_id, 'completed');

      const isCompleted = await CampaignModel.checkCampaignCompletion(entry.campaign_id);
      if (isCompleted) {
        await CampaignModel.updateCampaign(entry.campaign_id, entry.workspaceId, { status: 'completed' });
      }
    }
  }

  private replacePlaceholders(text: string, contact: any) {
    if (!text) return '';
    const fullName = `${contact.firstName || ''} ${contact.lastName || ''}`.trim();

    return text
      .replace(/{{?first_name}}?/g, contact.firstName || '')
      .replace(/{{?last_name}}?/g, contact.lastName || '')
      .replace(/{{?full_name}}?/g, fullName)
      .replace(/{{?company_name}}?/g, contact.company || '')
      .replace(/{{?company}}?/g, contact.company || '')
      .replace(/{{?email}}?/g, contact.workEmail || contact.enrichedEmail || contact.homeEmail || '');
  }

  private appendTrackingPixel(html: string, progressId: string) {
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const pixelUrl = `${baseUrl}/campaigns/track/open/${progressId}`;
    const pixelHtml = `<img src="${pixelUrl}" width="1" height="1" style="position:absolute; visibility:hidden; opacity:0; pointer-events:none;" alt="" />`;
    return html + pixelHtml;
  }

  private wrapLinksForTracking(html: string, progressId: string) {
    if (!html) return '';
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const hrefRegex = /href=(['"])(.*?)\1/g;

    return html.replace(hrefRegex, (match, quote, url) => {
      if (url.includes('/track/') || !url.startsWith('http')) {
        return match;
      }
      const trackingUrl = `${baseUrl}/campaigns/track/click/${progressId}?url=${encodeURIComponent(url)}`;
      return `href=${quote}${trackingUrl}${quote}`;
    });
  }

  private appendUnsubscribeLink(html: string, progressId: string) {
    if (!html) return '';
    const baseUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const unsubscribeUrl = `${baseUrl}/campaigns/track/unsubscribe/${progressId}`;

    const unsubscribeHtml = `
      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; font-family: sans-serif; font-size: 12px; color: #666; text-align: center;">
        If you no longer wish to receive these emails, you can 
        <a href="${unsubscribeUrl}" style="color: #666; text-decoration: underline;">unsubscribe here</a>.
      </div>
    `;

    if (html.includes('</body>')) {
      return html.replace('</body>', `${unsubscribeHtml}</body>`);
    }
    return html + unsubscribeHtml;
  }

  private normalizeEmailHtml(html: string) {
    if (!html) return '';
    return html.replace(/<p\b([^>]*)>/gi, (match, attrs) => {
      if (attrs.includes('style="')) {
        return `<p${attrs.replace('style="', 'style="margin: 0; padding: 0; ')}>`;
      } else if (attrs.includes("style='")) {
        return `<p${attrs.replace("style='", "style='margin: 0; padding: 0; ")}>`;
      } else {
        return `<p${attrs} style="margin: 0; padding: 0;">`;
      }
    });
  }

  private async makeRawEmail(options: any) {
    const compileTransporter = nodemailer.createTransport({
      streamTransport: true,
      buffer: true
    });
    const info = await compileTransporter.sendMail(options);
    return (info as any).message.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  private processBase64Images(html: string) {
    if (!html) return { html: '', attachments: [] };
    const attachments: any[] = [];
    let imageIndex = 0;
    
    const base64ImgRegex = /<img\s+([^>]*?)src=["']data:(image\/[^;]+);base64,([^"']+)["']([^>]*?)>/gi;
    
    const processedHtml = html.replace(base64ImgRegex, (match, beforeSrc, mimeType, base64Data, afterSrc) => {
      const extension = mimeType.split('/')[1] || 'png';
      const cid = `img_${Date.now()}_${imageIndex++}@reachvo`;
      
      attachments.push({
        filename: `image_${imageIndex}.${extension}`,
        content: Buffer.from(base64Data, 'base64'),
        cid: cid,
        contentType: mimeType
      });
      
      return `<img ${beforeSrc}src="cid:${cid}"${afterSrc}>`;
    });
    
    return {
      html: processedHtml,
      attachments
    };
  }
}
