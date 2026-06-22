import crypto from 'crypto';
import { getRedisConnection } from '@/lib/queue/redis';
import { WarmupModel } from '@/backend/models/warmup.model';
import { warmupQueue } from '@/lib/queue/queues';

export class WarmupWebhookService {
  /**
   * Verifies the Mailgun signature
   */
  static verifySignature(timestamp: string, token: string, signature: string): boolean {
    const signingKey = process.env.MAILGUN_SIGNING_KEY || process.env.MAILGUN_API_KEY;
    if (!signingKey) {
      throw new Error('Mailgun signing key config missing');
    }
    const signatureValue = timestamp + token;
    const computedSignature = crypto
      .createHmac('sha256', signingKey)
      .update(signatureValue)
      .digest('hex');

    return computedSignature === signature;
  }

  /**
   * Deduplicates the webhook using Redis
   */
  static async checkAndMarkDuplicate(token: string): Promise<boolean> {
    const redis = getRedisConnection();
    const redisKey = `webhook:mailgun:${token}`;
    const isDuplicate = await redis.get(redisKey);
    if (isDuplicate) {
      return true;
    }
    await redis.setex(redisKey, 86400, '1');
    return false;
  }

  /**
   * Extracts tracking ID from message-headers list
   */
  static async extractTrackingIdFromHeaders(messageHeaders: any[]): Promise<string | null> {
    let trackingId: string | null = null;
    
    for (const header of messageHeaders) {
      if (Array.isArray(header) && header.length >= 2) {
        const name = header[0]?.toLowerCase();
        const value = header[1];
        if (name === 'x-warmup-tracking-id') {
          trackingId = value;
          break;
        }
      }
    }

    if (!trackingId) {
      for (const header of messageHeaders) {
        if (Array.isArray(header) && header.length >= 2) {
          const name = header[0]?.toLowerCase();
          const value = header[1];
          if (name === 'in-reply-to' || name === 'references') {
            const msgIdMatch = value.match(/<?([^>]+)>?/);
            if (msgIdMatch) {
              const matchedMsgId = msgIdMatch[1];
              if (/^[a-f0-9-]{36}$/i.test(matchedMsgId)) {
                trackingId = matchedMsgId;
                break;
              } else {
                const threadId = await WarmupModel.getThreadIdByMessageId(matchedMsgId);
                if (threadId) {
                  const threadRecord = await WarmupModel.getThreadByTrackingId(threadId);
                  if (threadRecord) {
                    trackingId = threadRecord.trackingId;
                    break;
                  }
                }
              }
            }
          }
        }
      }
    }

    return trackingId;
  }

  /**
   * Processes the parsed Mailgun webhook payload
   */
  static async processWebhookPayload(payload: {
    senderEmail: string;
    recipientEmail: string;
    messageHeadersStr: string | null;
    subject: string;
    body: string;
    messageId: string;
  }) {
    let trackingId: string | null = null;
    
    if (payload.messageHeadersStr) {
      let messageHeaders = [];
      try {
        messageHeaders = JSON.parse(payload.messageHeadersStr);
      } catch (err: any) {
        console.error('[WarmupWebhook] Failed to parse message-headers JSON:', err.message);
        throw new Error('Invalid message-headers format');
      }
      trackingId = await this.extractTrackingIdFromHeaders(messageHeaders);
    }

    if (!trackingId && payload.senderEmail && payload.recipientEmail) {
      const activeThread = await WarmupModel.getLatestThreadBetween(payload.senderEmail, payload.recipientEmail);
      if (activeThread) {
        trackingId = activeThread.trackingId;
      }
    }

    if (!trackingId) {
      return { processed: false, reason: 'No tracking ID' };
    }

    const thread = await WarmupModel.getThreadByTrackingId(trackingId);
    if (!thread) {
      return { processed: false, reason: 'Thread not found' };
    }

    const recipientAccount = await WarmupModel.getWarmupAccountWithCredentials(thread.responderAccountId);
    if (!recipientAccount) {
      return { processed: false, reason: 'Recipient account not found' };
    }

    // Schedule the reply job with a natural randomized delay (15-45 mins)
    const delayMinutes = Math.floor(Math.random() * (45 - 15 + 1) + 15);
    const delayMs = delayMinutes * 60 * 1000;

    await warmupQueue.add('send-reply', {
      recipientAccountId: recipientAccount.id,
      senderEmail: payload.senderEmail,
      subject: payload.subject,
      body: payload.body,
      messageId: payload.messageId,
      threadId: trackingId,
      isSpamRecovery: false,
    }, {
      delay: delayMs,
      attempts: 2,
      backoff: { type: 'exponential', delay: 5000 }
    });

    return { processed: true };
  }
}
