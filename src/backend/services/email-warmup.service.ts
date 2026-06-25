import { google } from 'googleapis';
import fetch from 'node-fetch';
import nodemailer from 'nodemailer';
import Imap from 'imap-simple';
import { simpleParser } from 'mailparser';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import isBetween from 'dayjs/plugin/isBetween';
import crypto from 'crypto';
import { getRedisConnection } from '@/lib/queue/redis';
import { decrypt, encrypt } from '@/lib/utils/crypto';
import { callFastAPI } from '@/lib/internal-api/client';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';
import { WarmupModel } from '../models/warmup.model';
import { AccountHealthService } from './account-health.service';
import { DnsWarmupCheckerService } from './dns-warmup-checker.service';
import { warmupQueue } from '@/lib/queue/queues';
import { CampaignModel } from '../models/campaign.model';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isBetween);

const MICROSOFT_GRAPH_URL = 'https://graph.microsoft.com/v1.0';
const MICROSOFT_AUTH_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
const GOOGLE_MAILER_DAEMON = 'mailer-daemon@googlemail.com';

interface GenerateStarterResponse {
  subject: string;
  body: string;
}

interface GenerateReplyResponse {
  reply_body: string;
}

export class EmailWarmupService {
  private static getRedis() {
    return getRedisConnection();
  }

  private static getSecondsToMidnight(tzName = 'UTC'): number {
    try {
      const now = dayjs().tz(tzName);
      const midnight = now.endOf('day');
      const diffSeconds = midnight.diff(now, 'second');
      return Math.max(60, diffSeconds);
    } catch (error: any) {
      console.error(`[EmailWarmupService] Error calculating seconds to midnight for timezone ${tzName}:`, error.message);
      const now = dayjs().utc();
      const midnight = now.endOf('day');
      return Math.max(60, midnight.diff(now, 'second'));
    }
  }

  private static getZeptomailTransporter(account: any) {
    const port = parseInt(process.env.ZEPTOMAIL_SMTP_PORT || '587', 10);
    const isSecure = port === 465;
    return nodemailer.createTransport({
      host: process.env.ZEPTOMAIL_SMTP_HOST || 'smtp.zeptomail.com',
      port: port,
      secure: isSecure,
      auth: {
        user: process.env.ZEPTOMAIL_SMTP_USER || 'smtpproject',
        pass: account.mailgunApiKey || process.env.ZEPTOMAIL_SMTP_PASSWORD,
      },
    });
  }

  private static isWithinSchedule(schedule: any): boolean {
    if (!schedule) {
      schedule = {
        timezone: 'UTC',
        workingDays: [1, 2, 3, 4, 5],
        startTime: '09:00:00',
        endTime: '18:00:00',
      };
    }

    const tz = schedule.timezone || 'UTC';
    const nowInTz = dayjs().tz(tz);
    
    // Check Working Days
    const workingDays = schedule.workingDays || [1, 2, 3, 4, 5];
    const currentDay = nowInTz.day(); // 0 (Sun) to 6 (Sat)
    if (!workingDays.includes(currentDay)) return false;

    // Check Working Hours
    const startTimeStr = schedule.startTime || '09:00:00';
    const endTimeStr = schedule.endTime || '17:00:00';
    const startTime = dayjs(`${nowInTz.format('YYYY-MM-DD')} ${startTimeStr}`).tz(tz, true);
    const endTime = dayjs(`${nowInTz.format('YYYY-MM-DD')} ${endTimeStr}`).tz(tz, true);

    if (!nowInTz.isBetween(startTime, endTime, null, '[)')) return false;

    return true;
  }

  static async generateWarmupContent(): Promise<{ subject: string; body: string }> {
    try {
      const res = await callFastAPI<GenerateStarterResponse>('/internal/warmup/generate-starter', {});
      return { subject: res.subject, body: res.body };
    } catch (error) {
      console.error('[EmailWarmupService] AI Generation failed, falling back to static copy:', error);
      return {
        subject: 'Syncing up this week',
        body: 'Hi,\n\nHope all is well. I was reviewing our project notes from last week and wanted to see if we\'re still on track for the milestones. Let me know if you\'d like to schedule a quick call to align.\n\nBest,\nJordan',
      };
    }
  }

  static async generateWarmupReply(subject: string, body: string): Promise<string> {
    try {
      const res = await callFastAPI<GenerateReplyResponse>('/internal/warmup/generate-reply', { subject, body });
      return res.reply_body;
    } catch (error) {
      console.error('[EmailWarmupService] AI Reply Generation failed, falling back to static reply:', error);
      return 'Thanks for checking in! That sounds perfect. Let\'s connect on Thursday afternoon if you\'re free.';
    }
  }

  private static async limitConcurrency<T>(items: any[], limit: number, fn: (item: any) => Promise<T>): Promise<T[]> {
    const results: Promise<T>[] = [];
    const executing = new Set<Promise<any>>();
    for (const item of items) {
      const p = Promise.resolve().then(() => fn(item));
      results.push(p);
      executing.add(p);
      const clean = () => executing.delete(p);
      p.then(clean, clean);
      if (executing.size >= limit) {
        await Promise.race(executing);
      }
    }
    return Promise.all(results);
  }

  static async scheduleHourlyWarmupJobs() {
    try {
      const redis = this.getRedis();
      const lockKey = 'warmup:scheduler_lock';
      // 55-minute lock to prevent concurrent scheduled triggers in multi-process worker nodes
      const lockAcquired = await redis.set(lockKey, '1', 'PX', 55 * 60 * 1000, 'NX');
      if (!lockAcquired) return;

      const accounts = await WarmupModel.getActiveWarmupAccounts();
      if (accounts.length === 0) return;

      const keys = accounts.map(a => `warmup:cap_reached:${a.id}`);
      const capStatuses = await redis.mget(keys);
      const uncappedAccounts = accounts.filter((_, index) => !capStatuses[index]);

      if (uncappedAccounts.length === 0) return;

      for (const sender of uncappedAccounts) {
        try {
          let defaultSchedule = null;
          if (!sender.isInternalSeed) {
            defaultSchedule = await WarmupModel.getDefaultScheduleByUserId(sender.userId);
            if (!this.isWithinSchedule(defaultSchedule)) continue;
          }

          // DNS Check (CRM user accounts only, skip seeds)
          if (!sender.isInternalSeed && sender.userEmailAccountId) {
            const domain = sender.email.split('@')[1];
            if (domain) {
              const auth = await DnsWarmupCheckerService.getAuthScore(domain);
              let dnsScore = 0;
              if (auth.spf) dnsScore += 15;
              if (auth.dkim) dnsScore += 15;
              if (auth.dmarc) dnsScore += 15;
              if (auth.mx) dnsScore += 15;
              await AccountHealthService.updateDnsHealth(sender.userEmailAccountId, dnsScore);
            }
          }

          const tz = defaultSchedule?.timezone || 'UTC';
          const warmupStartedAt = sender.warmupStartedAt || new Date();
          const startLocal = dayjs(warmupStartedAt).tz(tz).startOf('day');
          const nowLocal = dayjs().tz(tz).startOf('day');
          const daysElapsed = Math.max(0, nowLocal.diff(startLocal, 'day'));

          const startingTarget = sender.initialTarget || 2;
          const maxLimit = sender.maxDailyLimit || 40;
          const dailyCap = Math.min(maxLimit, startingTarget + (daysElapsed * (sender.rampUpIncrement || 2)));

          const sentCount = await WarmupModel.getTodaySentCount(sender.id);
          const remaining = dailyCap - sentCount;

          if (remaining <= 0) {
            const secondsToMidnight = this.getSecondsToMidnight(defaultSchedule?.timezone || 'UTC');
            await redis.setex(`warmup:cap_reached:${sender.id}`, secondsToMidnight, '1');
            continue;
          }

          const nowInTz = dayjs().tz(tz);
          const hourStart = nowInTz.startOf('hour').toDate();
          const sentThisHour = await WarmupModel.getSentCountSince(sender.id, hourStart);

          const endHour = parseInt((defaultSchedule?.endTime || '18:00:00').split(':')[0], 10);
          const currentHour = nowInTz.hour();
          const remainingHours = Math.max(1, endHour - currentHour);
          
          const hourlyLimit = Math.ceil(remaining / remainingHours);
          const messagesToSend = Math.max(0, Math.min(hourlyLimit - sentThisHour, remaining));

          const pendingIncomingThreads = await WarmupModel.getPendingIncomingThreadsForAccount(sender.id);
          
          for (let jobIndex = 0; jobIndex < messagesToSend; jobIndex++) {
            const intervalMs = (55 * 60 * 1000) / messagesToSend;
            const senderIntId = parseInt(sender.id.replace(/[^0-9]/g, '')) || 1;
            const senderOffset = ((senderIntId * 7) % 15) * 60 * 1000;
            const randomJitter = Math.floor(Math.random() * (intervalMs * 0.5));
            const calculatedDelay = Math.min(55 * 60 * 1000, (jobIndex * intervalMs) + senderOffset + randomJitter);
            const scheduledTime = new Date(Date.now() + calculatedDelay);

            if (pendingIncomingThreads && pendingIncomingThreads.length > 0) {
              const threadToReply = pendingIncomingThreads.shift();
              if (threadToReply) {
                const lastLog = await WarmupModel.getLastLogForThread(threadToReply.id);

                if (lastLog) {
                  const logId = await WarmupModel.insertWarmupDailyLog({
                    workspaceId: sender.workspaceId,
                    senderAccountId: sender.id,
                    recipientAccountId: threadToReply.peer_account_id,
                    warmupThreadId: threadToReply.id,
                    mailgunMessageId: null,
                    status: 'queued',
                    sentAt: scheduledTime,
                  });

                  await warmupQueue.add('send-reply', {
                    recipientAccountId: sender.id,
                    senderEmail: threadToReply.peer_email,
                    subject: 'Re: Warmup',
                    body: '',
                    messageId: lastLog.mailgunMessageId,
                    threadId: threadToReply.trackingId,
                    dailyLogId: logId,
                  }, {
                    delay: calculatedDelay,
                    attempts: 3,
                    backoff: { type: 'exponential', delay: 10000 },
                  });
                  
                  continue;
                }
              }
            }

            const isSeederInitiated = Math.random() < 0.30;
            if (isSeederInitiated) {
              const seederSender = await WarmupModel.getRandomSeeder(sender.id);
              if (seederSender) {
                const logId = await WarmupModel.insertWarmupDailyLog({
                  workspaceId: sender.workspaceId,
                  senderAccountId: seederSender.id,
                  recipientAccountId: sender.id,
                  warmupThreadId: null,
                  mailgunMessageId: null,
                  status: 'queued',
                  sentAt: scheduledTime,
                });
                
                await warmupQueue.add('send-email', { 
                  senderId: seederSender.id, 
                  recipientId: sender.id,
                  dailyLogId: logId,
                }, { 
                  delay: calculatedDelay,
                  attempts: 3,
                  backoff: { type: 'exponential', delay: 10000 },
                });
                continue;
              }
            }

            const peer = await WarmupModel.getAvailablePeer(sender.id);
            if (!peer) break;

            const logId = await WarmupModel.insertWarmupDailyLog({
              workspaceId: sender.workspaceId,
              senderAccountId: sender.id,
              recipientAccountId: peer.id,
              warmupThreadId: null,
              mailgunMessageId: null,
              status: 'queued',
              sentAt: scheduledTime,
            });
            
            await warmupQueue.add('send-email', { 
              senderId: sender.id, 
              recipientId: peer.id,
              dailyLogId: logId,
            }, { 
              delay: calculatedDelay,
              attempts: 3,
              backoff: { type: 'exponential', delay: 10000 },
            });
          }

          // Reply Rate Monitor & Adaptive Pause
          const warmupGraceDays = parseInt(process.env.WARMUP_GRACE_DAYS || '4', 10);
          const accountAgeDays = (Date.now() - new Date(warmupStartedAt).getTime()) / (1000 * 60 * 60 * 24);
          const recentLogs = await WarmupModel.getRecentWarmupLogs(sender.id, 30);

          if (accountAgeDays >= warmupGraceDays && recentLogs.length >= 20) {
             const spamCount = recentLogs.filter(log => log.status === 'moved_from_spam' || log.isSpam).length;
             if (spamCount / recentLogs.length >= 0.5) {
               console.log(`[EmailWarmupService] SPAM THRESHOLD EXCEEDED for Warmup Account ID ${sender.id}. Pausing warmup for 3 days.`);
               await WarmupModel.pauseWarmupForAccount(sender.workspaceId, sender.userId, sender.id, 3);
             }
          }

        } catch (accountError) {
          console.error(`[EmailWarmupService] Failed scheduling for warmup account ID ${sender.id}:`, accountError);
        }
      }

      await WarmupModel.deleteOldWarmupLogs(90);
      
    } catch (error) {
      console.error("[EmailWarmupService] Error running warmup scheduler:", error);
    }
  }

  static async handleIncomingWarmup(
    recipientAccount: any, 
    senderEmail: string, 
    subject: string, 
    body: string, 
    messageId: string, 
    threadId?: string | null, 
    isSpamRecovery = false, 
    dailyLogId?: string | null, 
    landingCategory?: string | null
  ) {
    try {
      let thread = null;
      if (threadId) {
        thread = await WarmupModel.getThreadByTrackingId(threadId);
      }
      if (!thread) {
        thread = await WarmupModel.getLatestThreadBetween(senderEmail, recipientAccount.email);
      }

      const senderRow = await WarmupModel.getWarmupAccountByEmail(senderEmail);

      if (isSpamRecovery) {
        if (senderRow && !senderRow.isInternalSeed && senderRow.userEmailAccountId) {
          await AccountHealthService.recordPositiveSignal(senderRow.userEmailAccountId, 'email', 'SPAM_RECOVERY');
        }
        if (thread) {
          await WarmupModel.updateDailyLogToSpamRecovery(thread.id);
        }
      }

      if (landingCategory) {
        if (senderRow && !senderRow.isInternalSeed && senderRow.userEmailAccountId) {
          await AccountHealthService.recordPositiveSignal(senderRow.userEmailAccountId, 'email', 'SPAM_RECOVERY');
        }
        if (thread) {
          await WarmupModel.updateDailyLogCategory(thread.id, landingCategory);
        }
      }
      
      const replyBody = await this.generateWarmupReply(subject, body);

      const replyHeaders: Record<string, string> = {};
      if (messageId) {
        replyHeaders['In-Reply-To'] = messageId;
        replyHeaders['References'] = messageId;
      }

      const mailOptions = {
        to: senderEmail,
        subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`,
        html: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.5; color: #333;">${replyBody.replace(/\n/g, '<br>')}</div>`,
        headers: replyHeaders,
      };

      let outMessageId = messageId;

      if (recipientAccount.isInternalSeed && !recipientAccount.userEmailAccountId) {
        const transporter = this.getZeptomailTransporter(recipientAccount);
        const fromName = recipientAccount.displayName || 'Reachvo Warmup';
        const info = await transporter.sendMail({
          from: `"${fromName}" <${recipientAccount.email}>`,
          ...mailOptions,
        });
        outMessageId = info.messageId;
      } else {
        const result = await this.sendUserEmail(recipientAccount, mailOptions);
        if (result && result.messageId) {
          outMessageId = result.messageId;
        }
      }

      if (thread) {
        await WarmupModel.markDailyLogReplied(thread.id);
        const nextStatus = (thread.replyCount + 1 >= thread.maxReplies) ? 'completed' : 'pending_reply';
        await WarmupModel.updateThreadStatusAndReplyCount(thread.id, nextStatus);
        
        if (dailyLogId) {
          await WarmupModel.updateWarmupDailyLog(dailyLogId, {
            warmupThreadId: thread.id,
            mailgunMessageId: outMessageId,
            status: 'sent',
            sentAt: new Date(),
          });
        } else {
          await WarmupModel.insertWarmupDailyLog({
            workspaceId: recipientAccount.workspaceId,
            senderAccountId: recipientAccount.id,
            recipientAccountId: senderRow ? senderRow.id : (thread.initiatorAccountId === recipientAccount.id ? thread.responderAccountId : thread.initiatorAccountId),
            warmupThreadId: thread.id,
            mailgunMessageId: outMessageId,
            status: 'sent',
            sentAt: new Date(),
          });
        }
      }

      if (!recipientAccount.isInternalSeed && recipientAccount.userEmailAccountId) {
        await AccountHealthService.recordPositiveSignal(recipientAccount.userEmailAccountId, 'email', 'REPLY');
      }
      
      if (senderRow && !senderRow.isInternalSeed && senderRow.userEmailAccountId) {
        await AccountHealthService.recordPositiveSignal(senderRow.userEmailAccountId, 'email', 'OPEN');
      }

    } catch (error: any) {
      console.error(`[EmailWarmupService] Failed to process incoming warmup email for recipient ${recipientAccount.email}:`, sanitizeLogErrorMessage(error.message || String(error)));
    }
  }

  static async processWarmupInboxes() {
    try {
      const accounts = await WarmupModel.getAccountsForWarmup();
      const allWarmupAccounts = await WarmupModel.getActiveWarmupAccounts();
      const warmupEmails = new Set(allWarmupAccounts.map(a => a.email.toLowerCase()));

      await this.limitConcurrency(accounts, 5, async (account) => {
        try {
          if (account.provider === 'gmail') {
            await this._processGmailWarmupInbox(account, warmupEmails);
          } else if (account.provider === 'outlook') {
            await this._processOutlookWarmupInbox(account, warmupEmails);
          } else if (account.provider === 'smtp_imap' && account.imapHost) {
            await this._processImapWarmupInbox(account, warmupEmails);
          }
        } catch (accountErr: any) {
          console.error(`[EmailWarmupService] Inbox processing error for ${account.email}:`, sanitizeLogErrorMessage(accountErr.message || String(accountErr)));
        }
      });
    } catch (error: any) {
      console.error('[EmailWarmupService] processWarmupInboxes error:', sanitizeLogErrorMessage(error.message || String(error)));
    }
  }

  private static async _processGmailWarmupInbox(account: any, warmupEmails: Set<string>) {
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
      expiry_date: account.expiresAt ? new Date(account.expiresAt).getTime() : null,
    });

    if (!account.expiresAt || new Date(account.expiresAt) <= new Date()) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        const encryptedAccessToken = credentials.access_token ? encrypt(credentials.access_token, account.encryptionKeyId) : null;
        await CampaignModel.updateEmailAccountTokens(account.id, encryptedAccessToken, credentials.expiry_date ? new Date(credentials.expiry_date) : null);
        oauth2Client.setCredentials(credentials);
      } catch (e: any) {
        if (e.message?.includes('invalid_grant')) {
          await CampaignModel.deactivateEmailAccount(account.id);
        }
        return;
      }
    }

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    const since = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000);
    const q = `in:anywhere after:${since}`;

    try {
      const { data } = await gmail.users.messages.list({ 
        userId: 'me', 
        q, 
        maxResults: 20,
        includeSpamTrash: true,
      });
      const messages = data.messages || [];

      for (const msg of messages) {
        try {
          const full = await gmail.users.messages.get({ userId: 'me', id: msg.id || '', format: 'full' });
          const headers = full.data.payload?.headers || [];

          const fromHeader = headers.find(h => h.name?.toLowerCase() === 'from');
          const fromEmail = (fromHeader?.value?.match(/<([^>]+)>/)?.[1] || fromHeader?.value || '').toLowerCase().trim();

          const messageIdHeader = headers.find(h => h.name?.toLowerCase() === 'message-id');
          const msgId = messageIdHeader?.value || msg.id || '';

          if (fromEmail === account.email.toLowerCase().trim()) continue;

          const trackingIdHeader = headers.find(h => h.name?.toLowerCase() === 'x-warmup-tracking-id');
          let trackingId = trackingIdHeader?.value || null;

          if (!trackingId) {
            const inReplyToHeader = headers.find(header => header.name?.toLowerCase() === 'in-reply-to');
            const referencesHeader = headers.find(header => header.name?.toLowerCase() === 'references');
            const replyToValue = inReplyToHeader?.value || referencesHeader?.value || null;
            if (replyToValue) {
              const msgIdMatch = replyToValue.match(/<?([^>]+)>?/);
              if (msgIdMatch) {
                const matchedMsgId = msgIdMatch[1];
                if (/^[a-f0-9-]{36}$/i.test(matchedMsgId)) {
                  trackingId = matchedMsgId;
                } else {
                  const threadId = await WarmupModel.getThreadIdByMessageId(matchedMsgId);
                  if (threadId) {
                    const threadRecord = await WarmupModel.getThreadByTrackingId(threadId);
                    if (threadRecord) {
                      trackingId = threadRecord.trackingId;
                    }
                  }
                }
              }
            }
          }

          if (!trackingId && fromEmail && account.email) {
            const activeThread = await WarmupModel.getLatestThreadBetween(fromEmail, account.email);
            if (activeThread) {
              trackingId = activeThread.trackingId;
            }
          }

          if (!trackingId) continue;

          const thread = await WarmupModel.getThreadByTrackingId(trackingId);

          const isSpam = full.data.labelIds?.includes('SPAM');
          if (isSpam) {
            await gmail.users.messages.modify({
              userId: 'me', id: msg.id || '',
              requestBody: { removeLabelIds: ['SPAM', 'UNREAD'], addLabelIds: ['INBOX'] },
            });
            const senderRow = await WarmupModel.getWarmupAccountByEmail(fromEmail);
            if (senderRow && !senderRow.isInternalSeed && senderRow.userEmailAccountId) {
              await AccountHealthService.recordPositiveSignal(senderRow.userEmailAccountId, 'email', 'SPAM_RECOVERY');
            }
            if (thread) {
              await WarmupModel.updateDailyLogToSpamRecovery(thread.id);
            }
          }

          const categoryLabels = full.data.labelIds?.filter(label => label.startsWith('CATEGORY_') && label !== 'CATEGORY_PERSONAL') || [];
          const isCategorized = categoryLabels.length > 0;
          let landingCategory = null;
          if (isCategorized) {
            landingCategory = categoryLabels[0].replace('CATEGORY_', '').toLowerCase();
            await gmail.users.messages.modify({
              userId: 'me', id: msg.id || '',
              requestBody: { removeLabelIds: [...categoryLabels, 'UNREAD'], addLabelIds: ['INBOX'] },
            });
            const senderRow = await WarmupModel.getWarmupAccountByEmail(fromEmail);
            if (senderRow && !senderRow.isInternalSeed && senderRow.userEmailAccountId) {
              await AccountHealthService.recordPositiveSignal(senderRow.userEmailAccountId, 'email', 'SPAM_RECOVERY');
            }
            if (thread) {
              await WarmupModel.updateDailyLogCategory(thread.id, landingCategory);
            }
          }

          if (!fromEmail || !warmupEmails.has(fromEmail)) continue;

          const redis = this.getRedis();
          const redisKey = `warmup:processed_msg:${msg.id}`;
          const alreadyProcessed = await redis.get(redisKey);
          if (alreadyProcessed) continue;

          let isReplied = false;
          if (thread && (thread.status === 'completed' || thread.status === 'replied')) {
            isReplied = true;
          }

          if (isReplied) {
            await redis.set(redisKey, '1', 'EX', 86400);
            continue;
          }

          const subjectHeader = headers.find(h => h.name?.toLowerCase() === 'subject');
          const subject = subjectHeader?.value || 'Warmup Sync';

          let body = '';
          const parts = full.data.payload?.parts;
          if (parts) {
            for (const part of parts) {
              if (part.mimeType === 'text/plain' && part.body?.data) {
                body += Buffer.from(part.body.data, 'base64').toString('utf-8');
              }
            }
          } else if (full.data.payload?.body?.data) {
            body = Buffer.from(full.data.payload.body.data, 'base64').toString('utf-8');
          }

          const delayMs = Math.floor(Math.random() * (15 - 5 + 1) + 5) * 60 * 1000;
          await redis.set(redisKey, '1', 'EX', 86400);
          
          await warmupQueue.add('send-reply', {
            recipientAccountId: account.id,
            senderEmail: fromEmail,
            subject,
            body,
            messageId: msgId,
            threadId: trackingId || full.data.threadId,
            isSpamRecovery: isSpam || isCategorized,
            landingCategory: landingCategory,
          }, { delay: delayMs });
        } catch (msgErr: any) {
          console.error(`[EmailWarmupService] Gmail message processing error:`, sanitizeLogErrorMessage(msgErr.message));
        }
      }
    } catch (e: any) {
      console.error(`[EmailWarmupService] Gmail inbox scan error for ${account.email}:`, sanitizeLogErrorMessage(e.message));
    }
  }

  private static async _processOutlookWarmupInbox(account: any, warmupEmails: Set<string>) {
    const decryptedAccessToken = account.accessToken ? decrypt(account.accessToken, account.encryptionKeyId) : '';
    const decryptedRefreshToken = account.refreshToken ? decrypt(account.refreshToken, account.encryptionKeyId) : '';

    let accessToken = decryptedAccessToken;

    if (!account.expiresAt || new Date(account.expiresAt) <= new Date()) {
      try {
        const res = await fetch(MICROSOFT_AUTH_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: process.env.MicrosoftClientId || '',
            client_secret: process.env.MicrosoftClientSecret || '',
            refresh_token: decryptedRefreshToken,
            grant_type: 'refresh_token',
          }),
        });
        const tokens: any = await res.json();
        if (tokens.error) return;
        accessToken = tokens.access_token;
        const encryptedAccessToken = encrypt(tokens.access_token, account.encryptionKeyId);
        const encryptedRefreshToken = tokens.refresh_token ? encrypt(tokens.refresh_token, account.encryptionKeyId) : account.refreshToken;
        await CampaignModel.updateEmailAccountTokens(account.id, encryptedAccessToken, new Date(Date.now() + tokens.expires_in * 1000));
      } catch (e) {
        return;
      }
    }

    try {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const url = `${MICROSOFT_GRAPH_URL}/me/mailFolders/inbox/messages?$filter=receivedDateTime ge ${since}&$select=internetMessageHeaders,from,subject,body,id,conversationId,receivedDateTime&$top=20`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
      const data: any = await res.json();
      const messages = data.value || [];

      for (const message of messages) {
        try {
          const fromEmail = message.from?.emailAddress?.address?.toLowerCase().trim();
          
          if (fromEmail === account.email.toLowerCase().trim()) continue;
          if (!fromEmail || !warmupEmails.has(fromEmail)) continue;

          const msgId = message.id;
          const trackingIdHeader = message.internetMessageHeaders?.find((header: any) => header.name?.toLowerCase() === 'x-warmup-tracking-id');
          let trackingId = trackingIdHeader?.value || null;

          if (!trackingId && message.internetMessageHeaders) {
            const inReplyToHeader = message.internetMessageHeaders.find((header: any) => header.name?.toLowerCase() === 'in-reply-to');
            const referencesHeader = message.internetMessageHeaders.find((header: any) => header.name?.toLowerCase() === 'references');
            const replyToValue = inReplyToHeader?.value || referencesHeader?.value || null;
            if (replyToValue) {
              const msgIdMatch = replyToValue.match(/<?([^>]+)>?/);
              if (msgIdMatch) {
                const matchedMsgId = msgIdMatch[1];
                if (/^[a-f0-9-]{36}$/i.test(matchedMsgId)) {
                  trackingId = matchedMsgId;
                } else {
                  const threadId = await WarmupModel.getThreadIdByMessageId(matchedMsgId);
                  if (threadId) {
                    const threadRecord = await WarmupModel.getThreadByTrackingId(threadId);
                    if (threadRecord) {
                      trackingId = threadRecord.trackingId;
                    }
                  }
                }
              }
            }
          }

          if (!trackingId && fromEmail && account.email) {
            const activeThread = await WarmupModel.getLatestThreadBetween(fromEmail, account.email);
            if (activeThread) {
              trackingId = activeThread.trackingId;
            }
          }

          if (!trackingId) continue;

          const redis = this.getRedis();
          const redisKey = `warmup:processed_msg:${msgId}`;
          const alreadyProcessed = await redis.get(redisKey);
          if (alreadyProcessed) continue;

          let isReplied = false;
          if (trackingId) {
            const thread = await WarmupModel.getThreadByTrackingId(trackingId);
            if (thread && (thread.status === 'completed' || thread.status === 'replied')) {
              isReplied = true;
            }
          }
          
          if (isReplied) {
            await redis.set(redisKey, '1', 'EX', 86400);
            continue;
          }

          const delayMs = Math.floor(Math.random() * (15 - 5 + 1) + 5) * 60 * 1000;
          await redis.set(redisKey, '1', 'EX', 86400);

          await warmupQueue.add('send-reply', {
            recipientAccountId: account.id,
            senderEmail: fromEmail,
            subject: message.subject || 'Warmup Sync',
            body: message.body?.content || '',
            messageId: msgId,
            threadId: trackingId,
            isSpamRecovery: false,
          }, { delay: delayMs });
        } catch (msgErr: any) {
          console.error(`[EmailWarmupService] Outlook message processing error:`, sanitizeLogErrorMessage(msgErr.message));
        }
      }
    } catch (e: any) {
      console.error(`[EmailWarmupService] Outlook inbox scan error for ${account.email}:`, sanitizeLogErrorMessage(e.message));
    }
  }

  private static async _processImapWarmupInbox(account: any, warmupEmails: Set<string>) {
    const decryptedImapPassword = account.imapPassword ? decrypt(account.imapPassword, account.encryptionKeyId) : '';
    const decryptedSmtpPassword = account.smtpPassword ? decrypt(account.smtpPassword, account.encryptionKeyId) : '';

    const config = {
      imap: {
        user: account.imapLogin || account.smtpLogin,
        password: decryptedImapPassword || decryptedSmtpPassword,
        host: account.imapHost,
        port: account.imapPort || 993,
        tls: account.imapSsl !== undefined ? !!account.imapSsl : true,
        authTimeout: 10000,
        tlsOptions: { rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true },
      }
    };

    let connection: Imap.ImapSimple | null = null;
    try {
      connection = await Imap.connect(config);
      await connection.openBox('INBOX');
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const messages = await connection.search([['SINCE', since]], { bodies: ['HEADER', 'TEXT'], struct: true });
 
      for (const item of messages) {
        try {
          const headerPart = item.parts.find((p: any) => p.which === 'HEADER');
          if (!headerPart) continue;

          const rawHeaders = headerPart.body;
          const rawFrom = Array.isArray(rawHeaders['from']) ? rawHeaders['from'][0] : '';
          const rawSubject = Array.isArray(rawHeaders['subject']) ? rawHeaders['subject'][0] : 'Warmup Sync';
          const rawMsgId = Array.isArray(rawHeaders['message-id']) ? rawHeaders['message-id'][0] : null;

          const fromMatch = rawFrom.match(/<([^>]+)>/) || rawFrom.match(/(\S+@\S+)/);
          const fromEmail = (fromMatch ? fromMatch[1] : rawFrom).toLowerCase().trim();

          if (!fromEmail || fromEmail.includes('mailer-daemon') || fromEmail.includes('postmaster')) continue;
          if (fromEmail === account.email.toLowerCase().trim()) continue;
          if (!warmupEmails.has(fromEmail)) continue;

          const msgId = rawMsgId || item.attributes.uid.toString();

          let trackingId = Array.isArray(rawHeaders['x-warmup-tracking-id']) ? rawHeaders['x-warmup-tracking-id'][0] : null;

          if (!trackingId) {
            const replyToValue = (Array.isArray(rawHeaders['in-reply-to']) ? rawHeaders['in-reply-to'][0] : null) || 
                                 (Array.isArray(rawHeaders['references']) ? rawHeaders['references'][0] : null);
            if (replyToValue) {
              const msgIdMatch = replyToValue.match(/<?([^>]+)>?/);
              if (msgIdMatch) {
                const matchedMsgId = msgIdMatch[1];
                if (/^[a-f0-9-]{36}$/i.test(matchedMsgId)) {
                  trackingId = matchedMsgId;
                } else {
                  const threadId = await WarmupModel.getThreadIdByMessageId(matchedMsgId);
                  if (threadId) {
                    const threadRecord = await WarmupModel.getThreadByTrackingId(threadId);
                    if (threadRecord) {
                      trackingId = threadRecord.trackingId;
                    }
                  }
                }
              }
            }
          }

          if (!trackingId && fromEmail && account.email) {
            const activeThread = await WarmupModel.getLatestThreadBetween(fromEmail, account.email);
            if (activeThread) {
              trackingId = activeThread.trackingId;
            }
          }

          if (!trackingId) continue;

          const redis = this.getRedis();
          const redisKey = `warmup:processed_msg:${msgId}`;
          const alreadyProcessed = await redis.get(redisKey);
          if (alreadyProcessed) continue;

          let isReplied = false;
          if (trackingId) {
            const thread = await WarmupModel.getThreadByTrackingId(trackingId);
            if (thread && (thread.status === 'completed' || thread.status === 'replied')) {
              isReplied = true;
            }
          }
          
          if (isReplied) {
            await redis.set(redisKey, '1', 'EX', 86400);
            continue;
          }

          const textPart = item.parts.find((p: any) => p.which === 'TEXT') || item.parts.find((p: any) => p.which === '');
          let body = '';
          if (textPart && textPart.body) {
            const parsedFull = await simpleParser(Buffer.from(textPart.body));
            body = parsedFull.text || '';
          }

          const delayMs = Math.floor(Math.random() * (15 - 5 + 1) + 5) * 60 * 1000;
          await redis.set(redisKey, '1', 'EX', 86400);

          await warmupQueue.add('send-reply', {
            recipientAccountId: account.id,
            senderEmail: fromEmail,
            subject: rawSubject,
            body,
            messageId: msgId,
            threadId: trackingId,
            isSpamRecovery: false,
          }, { delay: delayMs });
        } catch (msgErr: any) {
          console.error(`[EmailWarmupService] IMAP message processing error:`, sanitizeLogErrorMessage(msgErr.message));
        }
      }

      connection.end();
    } catch (e: any) {
      console.error(`[EmailWarmupService] IMAP inbox scan error for ${account.email}:`, sanitizeLogErrorMessage(e.message));
      if (connection) {
        try { connection.end(); } catch (_) {}
      }
    }
  }

  static async sendSingleWarmupEmail(senderId: string, recipientId: string, dailyLogId?: string | null) {
    const sender = await WarmupModel.getWarmupAccountWithCredentials(senderId);
    const recipient = await WarmupModel.getWarmupAccountWithCredentials(recipientId);

    if (!sender) throw new Error(`Sender account with ID ${senderId} not found`);
    if (!recipient) throw new Error(`Recipient account with ID ${recipientId} not found`);

    const generated = await this.generateWarmupContent();
    const subject = generated.subject;
    const body = generated.body;

    const trackingId = crypto.randomUUID();

    const mailOptions = {
      to: recipient.email,
      subject: subject,
      text: body,
      html: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.5; color: #333;">${body.replace(/\n/g, '<br>')}</div>`,
      headers: {
        'X-Warmup-Tracking-ID': trackingId,
        'In-Reply-To': trackingId,
        'References': trackingId,
      } as any,
    };

    let result: { messageId: string | null } = { messageId: null };

    if (sender.isInternalSeed && !sender.userEmailAccountId) {
      const transporter = this.getZeptomailTransporter(sender);
      const fromName = sender.displayName || 'Reachvo Warmup';
      const info = await transporter.sendMail({
        from: `"${fromName}" <${sender.email}>`,
        ...mailOptions,
      });
      result = { messageId: info.messageId };
    } else {
      result = await this.sendUserEmail(sender, mailOptions);
    }

    console.log(`[EmailWarmupService] Email successfully dispatched. MsgId: ${result.messageId}`);

    const randomMaxReplies = Math.floor(Math.random() * (7 - 3 + 1)) + 3;
    const thread = await WarmupModel.insertWarmupThread({
      workspaceId: sender.workspaceId,
      trackingId: trackingId,
      initiatorAccountId: senderId,
      responderAccountId: recipientId,
      status: 'pending_reply',
      replyCount: 0,
      maxReplies: randomMaxReplies,
      lastMessageAt: new Date(),
    });

    if (dailyLogId) {
      await WarmupModel.updateWarmupDailyLog(dailyLogId, {
        warmupThreadId: thread.id,
        mailgunMessageId: result.messageId,
        status: 'sent',
        sentAt: new Date(),
      });
    } else {
      await WarmupModel.insertWarmupDailyLog({
        workspaceId: sender.workspaceId,
        senderAccountId: senderId,
        recipientAccountId: recipientId,
        warmupThreadId: thread.id,
        mailgunMessageId: result.messageId,
        status: 'sent',
        sentAt: new Date(),
      });
    }

    return { threadId: thread.id, messageId: result.messageId, trackingId };
  }

  /**
   * Internal sender method aligned to campaign execution
   */
  private static async sendUserEmail(account: any, mailOptions: any): Promise<{ messageId: string | null; threadId?: string | null }> {
    if (!account.emailAccount) {
      throw new Error(`Email credentials not attached to warmup account ${account.email}`);
    }

    const emailAcc = account.emailAccount;

    if (emailAcc.provider === 'smtp_imap') {
      const decryptedSmtpPassword = emailAcc.smtpPassword || '';
      const port = emailAcc.smtpPort || 587;
      const secure = emailAcc.smtpSsl || port === 465;

      const transporter = nodemailer.createTransport({
        host: emailAcc.smtpHost || '',
        port: port,
        secure: secure,
        auth: {
          user: emailAcc.smtpLogin || emailAcc.email,
          pass: decryptedSmtpPassword,
        },
        tls: {
          rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true,
        },
      });

      const info = await transporter.sendMail({
        from: `"${emailAcc.displayName || emailAcc.email}" <${emailAcc.email}>`,
        ...mailOptions,
      });
      return { messageId: info.messageId || null, threadId: null };
    }
    else if (emailAcc.provider === 'gmail') {
      const decryptedAccessToken = emailAcc.accessToken ? decrypt(emailAcc.accessToken, emailAcc.encryptionKeyId) : '';
      const decryptedRefreshToken = emailAcc.refreshToken ? decrypt(emailAcc.refreshToken, emailAcc.encryptionKeyId) : '';

      const oauth2Client = new google.auth.OAuth2(
        process.env.GoogleClientId,
        process.env.GoogleClientSecret,
        process.env.GOOGLE_REDIRECT_CRM_URI
      );

      oauth2Client.setCredentials({
        access_token: decryptedAccessToken,
        refresh_token: decryptedRefreshToken,
        expiry_date: emailAcc.expiresAt ? new Date(emailAcc.expiresAt).getTime() : null,
      });

      if (!emailAcc.expiresAt || new Date(emailAcc.expiresAt) <= new Date()) {
        try {
          const { credentials } = await oauth2Client.refreshAccessToken();
          const encryptedAccessToken = credentials.access_token ? encrypt(credentials.access_token, emailAcc.encryptionKeyId) : null;
          await CampaignModel.updateEmailAccountTokens(emailAcc.id, encryptedAccessToken, credentials.expiry_date ? new Date(credentials.expiry_date) : null);
          oauth2Client.setCredentials(credentials);
        } catch (error: any) {
          if (error.message?.includes('invalid_grant')) {
            await CampaignModel.deactivateEmailAccount(emailAcc.id);
          }
          throw error;
        }
      }

      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
      
      // Build MIME message manually to inject X-headers properly
      const headers = [
        `To: ${mailOptions.to}`,
        `Subject: ${mailOptions.subject}`,
        'Content-Type: text/html; charset=utf-8',
        'MIME-Version: 1.0'
      ];
      if (mailOptions.headers) {
        for (const [key, val] of Object.entries(mailOptions.headers)) {
          headers.push(`${key}: ${val}`);
        }
      }

      const mimeMsg = [...headers, '', mailOptions.html].join('\n');
      const base64Safe = Buffer.from(mimeMsg).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      const response = await gmail.users.messages.send({
        userId: 'me',
        requestBody: { raw: base64Safe },
      });

      return { messageId: response.data.id || null, threadId: response.data.threadId || null };
    }
    else if (emailAcc.provider === 'outlook') {
      const decryptedAccessToken = emailAcc.accessToken ? decrypt(emailAcc.accessToken, emailAcc.encryptionKeyId) : '';
      const decryptedRefreshToken = emailAcc.refreshToken ? decrypt(emailAcc.refreshToken, emailAcc.encryptionKeyId) : '';

      let accessToken = decryptedAccessToken;
      if (!emailAcc.expiresAt || new Date(emailAcc.expiresAt) <= new Date()) {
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
              await CampaignModel.deactivateEmailAccount(emailAcc.id);
            }
            throw new Error(`Outlook refresh failed: ${tokens.error_description}`);
          }

          accessToken = tokens.access_token;
          const encryptedAccessToken = encrypt(tokens.access_token, emailAcc.encryptionKeyId);
          const encryptedRefreshToken = tokens.refresh_token ? encrypt(tokens.refresh_token, emailAcc.encryptionKeyId) : emailAcc.refreshToken;
          await CampaignModel.updateEmailAccountTokens(emailAcc.id, encryptedAccessToken, new Date(Date.now() + tokens.expires_in * 1000));
        } catch (error) {
          throw error;
        }
      }

      // Compose InternetMessageHeaders to inject tracking UUID
      const internetHeaders = [];
      if (mailOptions.headers) {
        for (const [key, val] of Object.entries(mailOptions.headers)) {
          internetHeaders.push({ name: key, value: val });
        }
      }

      const requestBody: any = {
        message: {
          subject: mailOptions.subject,
          body: { contentType: 'HTML', content: mailOptions.html },
          toRecipients: [{ emailAddress: { address: mailOptions.to } }],
          internetMessageHeaders: internetHeaders,
        }
      };

      const createRes = await fetch(`${MICROSOFT_GRAPH_URL}/me/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody.message),
      });

      if (!createRes.ok) {
        const error = await createRes.json() as any;
        throw new Error(`Outlook draft creation failed: ${error.message || 'Unknown error'}`);
      }

      const draft: any = await createRes.json();

      const sendRes = await fetch(`${MICROSOFT_GRAPH_URL}/me/messages/${draft.id}/send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!sendRes.ok) {
        throw new Error(`Outlook message send failed: Status ${sendRes.status}`);
      }

      return { messageId: draft.id, threadId: draft.conversationId };
    }

    throw new Error(`Unsupported email provider type: ${emailAcc.provider}`);
  }
}
