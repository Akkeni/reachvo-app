import { google } from 'googleapis';
import fetch from 'node-fetch';
import Imap from 'imap-simple';
import { simpleParser } from 'mailparser';
import { decrypt, encrypt } from '@/lib/utils/crypto';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';
import { CampaignModel } from '../models/campaign.model';

const MICROSOFT_GRAPH_URL = 'https://graph.microsoft.com/v1.0';
const MICROSOFT_AUTH_URL = 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
const MICROSOFT_POSTMASTER_EMAIL = 'postmaster@outlook.com';
const MICROSOFT_UNDELIVERABLE_SUBJECT = 'Undeliverable:';
const GOOGLE_MAILER_DAEMON = 'mailer-daemon@googlemail.com';

interface BounceInfo {
  failed_email: string;
  reason: string;
  date: Date;
}

interface ReplyInfo {
  from: string;
  date: Date;
  messageId: string;
  threadId?: string | null;
  inReplyTo?: string | null;
  references?: string | null;
}

export class BounceDetectionService {
  private static hardBounceRegexes = [
    /Delivery to the following recipient failed permanently:\s+([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)\s*:\s*Recipient address rejected/i,
    /Address not found[\s\S]*?([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    /The email account that you tried to reach does not exist.*?([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    /Message not delivered[\s\S]*?([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    /550 5\.1\.1[\s\S]*?([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i,
    /Final-Recipient: rfc822;\s*([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/i
  ];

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

  private static async parseImapBody(body: any): Promise<any> {
    if (!body) return {};
    if (typeof body === 'string') {
      return await simpleParser(Buffer.from(body));
    }
    if (Buffer.isBuffer(body)) {
      return await simpleParser(body);
    }
    if (typeof body === 'object') {
      const fromHeader = body.from?.[0] || '';
      const fromEmail = fromHeader.match(/<([^>]+)>/)?.[1] || fromHeader;
      return {
        from: { value: [{ address: fromEmail }] },
        inReplyTo: body['in-reply-to']?.[0] || null,
        references: body['references'] || null,
        text: body.text || ''
      };
    }
    return {};
  }

  private static extractFailedEmail(text: string): string | null {
    if (!text) return null;
    for (const regex of this.hardBounceRegexes) {
      const match = text.match(regex);
      if (match && match[1]) {
        return match[1].toLowerCase().trim();
      }
    }
    return null;
  }

  static async detectBounces() {
    try {
      const accounts = await CampaignModel.getActiveEmailAccountsForBounceCheck();

      await this.limitConcurrency(accounts, 5, async (account) => {
        try {
          const lastCheck = account.lastBounceCheckAt
            ? new Date(account.lastBounceCheckAt)
            : new Date(Date.now() - 24 * 60 * 60 * 1000);

          let bouncesFound: BounceInfo[] = [];
          let repliesFound: ReplyInfo[] = [];

          if (account.provider === 'gmail') {
            bouncesFound = await this.checkGmailBounces(account, lastCheck);
            repliesFound = await this.checkGmailReplies(account, lastCheck);
          } else if (account.provider === 'outlook') {
            bouncesFound = await this.checkOutlookBounces(account, lastCheck);
            repliesFound = await this.checkOutlookReplies(account, lastCheck);
          } else if (account.provider === 'smtp_imap') {
            bouncesFound = await this.checkIMAPBounces(account, lastCheck);
            repliesFound = await this.checkIMAPReplies(account, lastCheck);
          }

          if (bouncesFound.length > 0) {
            await this.processBounces(account, bouncesFound);
          }

          if (repliesFound.length > 0) {
            await this.processReplies(account, repliesFound);
          }

          await CampaignModel.updateEmailAccountLastBounceCheck(account.id);
        } catch (error: any) {
          console.error(`[BounceDetectionService] Error syncing email account ID ${account.id} (${account.email}):`, sanitizeLogErrorMessage(error.message || String(error)));
        }
      });
    } catch (error: any) {
      console.error('[BounceDetectionService] Critical error in sync cycle:', sanitizeLogErrorMessage(error.message || String(error)));
    }
  }

  private static async checkGmailBounces(account: any, sinceTime: Date): Promise<BounceInfo[]> {
    const bounces: BounceInfo[] = [];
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
      expiry_date: account.expiresAt ? new Date(account.expiresAt).getTime() : undefined
    });

    if (!account.expiresAt || new Date(account.expiresAt) <= new Date()) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        const encryptedAccessToken = credentials.access_token ? encrypt(credentials.access_token, account.encryptionKeyId) : null;
        await CampaignModel.updateEmailAccountTokens(
          account.id,
          encryptedAccessToken,
          credentials.expiry_date ? new Date(credentials.expiry_date) : null
        );
        oauth2Client.setCredentials(credentials);
      } catch (error: any) {
        console.error(`[BounceDetectionService] Failed to refresh Gmail token for ${account.email}:`, sanitizeLogErrorMessage(error.message));
        if (error?.message?.includes('invalid_grant')) {
          await CampaignModel.deactivateEmailAccount(account.id);
        }
        return [];
      }
    }

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    const secondsSinceEpoch = Math.floor(sinceTime.getTime() / 1000);
    const q = `from:${GOOGLE_MAILER_DAEMON} after:${secondsSinceEpoch}`;

    try {
      const response = await gmail.users.messages.list({
        userId: 'me',
        q: q,
        maxResults: 50
      });

      const messages = response.data.messages || [];

      for (const msg of messages) {
        const msgData = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id || '',
          format: 'full'
        });

        let bodyData = '';
        const payload = msgData.data.payload;
        const parts = payload?.parts;
        if (parts) {
          for (const part of parts) {
            if (part.mimeType === 'text/plain' && part.body?.data) {
              bodyData += Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
          }
        } else if (payload?.body?.data) {
          bodyData = Buffer.from(payload.body.data, 'base64').toString('utf-8');
        }

        const failedEmail = this.extractFailedEmail(bodyData);
        if (failedEmail) {
          bounces.push({
            failed_email: failedEmail,
            reason: 'Delivery Status Notification (Failure)',
            date: msgData.data.internalDate ? new Date(parseInt(msgData.data.internalDate)) : new Date()
          });
        }
      }
    } catch (error: any) {
      console.error(`[BounceDetectionService] Gmail API Error for ${account.email}:`, sanitizeLogErrorMessage(error.message));
    }

    return bounces;
  }

  private static async checkOutlookBounces(account: any, sinceTime: Date): Promise<BounceInfo[]> {
    const bounces: BounceInfo[] = [];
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
          }
          throw new Error(tokens.error_description);
        }

        accessToken = tokens.access_token;
        const encryptedAccessToken = encrypt(tokens.access_token, account.encryptionKeyId);
        const encryptedRefreshToken = tokens.refresh_token ? encrypt(tokens.refresh_token, account.encryptionKeyId) : account.refreshToken;
        
        await CampaignModel.updateOutlookAccountTokens(account.id, {
          accessToken: encryptedAccessToken,
          refreshToken: encryptedRefreshToken,
          expiresAt: new Date(Date.now() + tokens.expires_in * 1000)
        });
      } catch (error: any) {
        console.error(`[BounceDetectionService] Failed to refresh Outlook token for ${account.email}:`, sanitizeLogErrorMessage(error.message));
        return [];
      }
    }

    try {
      const dateStr = sinceTime.toISOString();
      const url = `${MICROSOFT_GRAPH_URL}/me/messages?$filter=receivedDateTime ge ${dateStr} and (from/emailAddress/address eq '${MICROSOFT_POSTMASTER_EMAIL}' or startswith(subject, '${MICROSOFT_UNDELIVERABLE_SUBJECT}'))&$select=body,receivedDateTime`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      const data: any = await response.json();

      const messages = data.value || [];

      for (const msg of messages) {
        const bodyText = msg.body?.content || '';
        const failedEmail = this.extractFailedEmail(bodyText);
        if (failedEmail) {
          bounces.push({
            failed_email: failedEmail,
            reason: 'Undeliverable message returned by server',
            date: new Date(msg.receivedDateTime)
          });
        }
      }
    } catch (error: any) {
      console.error(`[BounceDetectionService] Outlook API Error for ${account.email}:`, sanitizeLogErrorMessage(error.message));
    }

    return bounces;
  }

  private static async checkIMAPBounces(account: any, sinceTime: Date): Promise<BounceInfo[]> {
    if (!account.imapHost) return [];

    const bounces: BounceInfo[] = [];
    const decryptedImapPassword = account.imapPassword ? decrypt(account.imapPassword, account.encryptionKeyId) : '';
    const decryptedSmtpPassword = account.smtpPassword ? decrypt(account.smtpPassword, account.encryptionKeyId) : '';

    const config = {
      imap: {
        user: account.imapLogin || account.smtpLogin,
        password: decryptedImapPassword || decryptedSmtpPassword,
        host: account.imapHost,
        port: account.imapPort || 993,
        tls: account.imapSsl !== undefined ? !!account.imapSsl : !!account.smtpSsl,
        authTimeout: 10000,
        tlsOptions: {
          rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true
        }
      }
    };

    try {
      const connection = await Imap.connect(config);
      await connection.openBox('INBOX');

      const searchCriteria = [
        ['SINCE', sinceTime],
        ['OR', ['FROM', 'mailer-daemon'], ['FROM', 'postmaster']]
      ];
      const fetchOptions = { bodies: ['HEADER', 'TEXT'], struct: true };

      const messages = await connection.search(searchCriteria, fetchOptions);

      for (const item of messages) {
        const all = item.parts.find(part => part.which === 'TEXT') || item.parts.find(part => part.which === '');
        if (all) {
          const parsed = await this.parseImapBody(all.body);
          const failedEmail = this.extractFailedEmail(parsed.text);
          if (failedEmail) {
            bounces.push({
              failed_email: failedEmail,
              reason: 'SMTP Delivery Failure',
              date: item.attributes.date
            });
          }
        }
      }

      connection.end();
    } catch (error: any) {
      console.error(`[BounceDetectionService] IMAP Error for ${account.email}:`, sanitizeLogErrorMessage(error.message));
    }

    return bounces;
  }

  private static async processBounces(account: any, bounces: BounceInfo[]) {
    for (const bounce of bounces) {
      try {
        const match = await CampaignModel.findExecutedCampaignProgressForEmail(account.workspaceId, bounce.failed_email);

        if (match) {
          await CampaignModel.updateCampaignProgressBounce(match.id, bounce.date || new Date(), bounce.reason);
        }
      } catch (error: any) {
        console.error(`[BounceDetectionService] DB Error processing bounce for ${bounce.failed_email}:`, sanitizeLogErrorMessage(error.message));
      }
    }
  }

  private static async checkGmailReplies(account: any, sinceTime: Date): Promise<ReplyInfo[]> {
    const replies: ReplyInfo[] = [];
    const decryptedAccessToken = account.accessToken ? decrypt(account.accessToken, account.encryptionKeyId) : '';
    const decryptedRefreshToken = account.refreshToken ? decrypt(account.refreshToken, account.encryptionKeyId) : '';

    const oauth2Client = new google.auth.OAuth2(
      process.env.GoogleClientId,
      process.env.GoogleClientSecret,
      process.env.GOOGLE_REDIRECT_CRM_URI
    );
    oauth2Client.setCredentials({ access_token: decryptedAccessToken, refresh_token: decryptedRefreshToken });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    const secondsSinceEpoch = Math.floor(sinceTime.getTime() / 1000);
    const q = `-from:${GOOGLE_MAILER_DAEMON} -from:postmaster in:inbox after:${secondsSinceEpoch}`;

    try {
      const response = await gmail.users.messages.list({ userId: 'me', q: q, maxResults: 50 });
      const messages = response.data.messages || [];

      for (const msg of messages) {
        const msgData = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id || '',
          format: 'metadata',
          metadataHeaders: ['From', 'In-Reply-To', 'References']
        });
        
        const headers = msgData.data.payload?.headers || [];
        const fromHeader = headers.find(h => h.name?.toLowerCase() === 'from');
        const fromEmail = fromHeader ? fromHeader.value?.match(/<([^>]+)>/)?.[1] || fromHeader.value : '';

        const inReplyToHeader = headers.find(h => h.name?.toLowerCase() === 'in-reply-to');
        const referencesHeader = headers.find(h => h.name?.toLowerCase() === 'references');

        if (fromEmail) {
          replies.push({
            from: fromEmail.toLowerCase().trim(),
            date: msgData.data.internalDate ? new Date(parseInt(msgData.data.internalDate)) : new Date(),
            messageId: msgData.data.id || '',
            threadId: msgData.data.threadId || null,
            inReplyTo: inReplyToHeader ? inReplyToHeader.value : null,
            references: referencesHeader ? referencesHeader.value : null
          });
        }
      }
    } catch (error: any) { 
      console.error(`[BounceDetectionService] Gmail Reply Sync Error for ${account.email}:`, sanitizeLogErrorMessage(error.message)); 
      if (error?.message?.includes('invalid_grant')) {
        await CampaignModel.deactivateEmailAccount(account.id);
      }
    }
    return replies;
  }

  private static async checkOutlookReplies(account: any, sinceTime: Date): Promise<ReplyInfo[]> {
    const replies: ReplyInfo[] = [];
    const decryptedAccessToken = account.accessToken ? decrypt(account.accessToken, account.encryptionKeyId) : '';
    try {
      const dateStr = sinceTime.toISOString();
      const url = `${MICROSOFT_GRAPH_URL}/me/messages?$filter=receivedDateTime ge ${dateStr} and not(from/emailAddress/address eq '${MICROSOFT_POSTMASTER_EMAIL}')&$select=from,receivedDateTime,id,conversationId`;
      const response = await fetch(url, { headers: { 'Authorization': `Bearer ${decryptedAccessToken}` } });
      const data: any = await response.json();
      (data.value || []).forEach((message: any) => {
        if (message.from?.emailAddress?.address) {
          replies.push({
            from: message.from.emailAddress.address.toLowerCase().trim(),
            date: new Date(message.receivedDateTime),
            messageId: message.id,
            threadId: message.conversationId
          });
        }
      });
    } catch (error: any) { 
      console.error(`[BounceDetectionService] Outlook Reply Sync Error:`, sanitizeLogErrorMessage(error.message)); 
    }
    return replies;
  }

  private static async checkIMAPReplies(account: any, sinceTime: Date): Promise<ReplyInfo[]> {
    if (!account.imapHost) return [];

    const replies: ReplyInfo[] = [];
    const decryptedImapPassword = account.imapPassword ? decrypt(account.imapPassword, account.encryptionKeyId) : '';
    const decryptedSmtpPassword = account.smtpPassword ? decrypt(account.smtpPassword, account.encryptionKeyId) : '';

    const config = {
      imap: {
        user: account.imapLogin || account.smtpLogin,
        password: decryptedImapPassword || decryptedSmtpPassword,
        host: account.imapHost,
        port: account.imapPort || 993,
        tls: account.imapSsl !== undefined ? !!account.imapSsl : !!account.smtpSsl,
        authTimeout: 10000,
        tlsOptions: {
          rejectUnauthorized: process.env.ALLOW_INSECURE_SMTP_IMAP === 'true' ? false : true
        }
      }
    };

    try {
      const connection = await Imap.connect(config);
      await connection.openBox('INBOX');

      const searchCriteria = [['SINCE', sinceTime]];
      const fetchOptions = { bodies: ['HEADER', 'TEXT'], struct: true };

      const messages = await connection.search(searchCriteria, fetchOptions);

      for (const item of messages) {
        const headerPart = item.parts.find(part => part.which === 'HEADER');
        if (headerPart) {
          const parsed = await this.parseImapBody(headerPart.body);
          const fromEmail = parsed.from?.value?.[0]?.address;
          if (fromEmail) {
            const lowerFrom = fromEmail.toLowerCase().trim();
            if (lowerFrom.includes('mailer-daemon') || lowerFrom.includes('postmaster')) {
               continue;
            }
            replies.push({
              from: lowerFrom,
              date: item.attributes.date,
              messageId: item.attributes.uid?.toString() || '',
              inReplyTo: parsed.inReplyTo,
              references: parsed.references
            });
          }
        }
      }

      connection.end();
    } catch (error: any) {
      console.error(`[BounceDetectionService] IMAP Reply Error for ${account.email}:`, sanitizeLogErrorMessage(error.message));
    }

    return replies;
  }

  private static async processReplies(account: any, replies: ReplyInfo[]) {
    for (const reply of replies) {
      try {
        const refIds: string[] = [];
        const extractIds = (val: any) => {
          if (!val) return;
          if (Array.isArray(val)) {
            val.forEach(extractIds);
            return;
          }
          if (typeof val === 'string') {
            const matches = val.match(/<([^>]+)>/g);
            if (matches) {
              matches.forEach(m => refIds.push(m.replace(/[<>]/g, '').trim()));
            } else {
              val.split(/[\s,]+/).forEach(token => {
                const clean = token.trim();
                if (clean) refIds.push(clean);
              });
            }
          }
        };
        extractIds(reply.inReplyTo);
        extractIds(reply.references);
        const cleanRefIds = [...new Set(refIds.filter(Boolean))];

        const match = await CampaignModel.findExecutedCampaignProgressForReply({
          workspaceId: account.workspaceId,
          from: reply.from,
          threadId: reply.threadId,
          cleanRefIds
        });

        if (match) {
          await CampaignModel.updateCampaignProgressReply(match.id, reply.date);
        }
      } catch (error: any) {
        console.error(`[BounceDetectionService] Error processing reply from ${reply.from}:`, sanitizeLogErrorMessage(error.message));
      }
    }
  }
}
