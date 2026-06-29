import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { CampaignModel } from '@/backend/models/campaign.model';

interface Attendee {
  attendee_provider_id?: string;
  user_id?: string;
}

interface WebhookPayload {
  account_id?: string;
  id?: string;
  user_id?: string;
  is_sender?: boolean;
  chat_id?: string;
  sender_id?: string;
  seen?: boolean;
  attendees?: Attendee[];
}

interface UnipileEvent {
  event?: string;
  event_type?: string;
  type?: string;
  account_id?: string;
  user_id?: string;
  user_provider_id?: string;
  is_sender?: boolean;
  chat_id?: string;
  attendees?: Attendee[];
  seen?: boolean;
  payload?: WebhookPayload;
}

export class UnipileWebhookController {
  static verifySignature(signatureHeader: string | null, rawBody: string, secretKey: string): boolean {
    if (!signatureHeader) return false;
    try {
      const parts = signatureHeader.split(',');
      const timestampPart = parts.find(p => p.startsWith('t='));
      const signaturePart = parts.find(p => p.startsWith('v0='));

      if (!timestampPart || !signaturePart) return false;

      const timestamp = timestampPart.split('=')[1];
      const providedSignature = signaturePart.split('=')[1];

      const signedPayload = `${timestamp}.${rawBody}`;
      const computedSignature = crypto
        .createHmac('sha256', secretKey)
        .update(signedPayload)
        .digest('hex');

      const pBuf = Buffer.from(providedSignature, 'hex');
      const cBuf = Buffer.from(computedSignature, 'hex');

      return pBuf.length === cBuf.length && crypto.timingSafeEqual(pBuf, cBuf);
    } catch {
      return false;
    }
  }

  static async handleWebhook(rawBody: string, headers: Headers) {
    let secret = process.env.UNIPILE_WEBHOOK_SECRET;

    try {
      const { prisma } = await import('@/lib/prisma');
      const cachedSetting = await prisma.systemSetting.findUnique({
        where: { key: 'unipile_webhook_secret' }
      });
      if (cachedSetting?.value) {
        secret = cachedSetting.value;
      }
    } catch (err: any) {
      console.warn('[Unipile Webhook] Failed to fetch secret from database, using env fallback:', err.message);
    }

    if (secret) {
      const signatureHeader = headers.get('unipile-signature') || headers.get('x-unipile-signature');
      const isValid = this.verifySignature(signatureHeader, rawBody, secret);
      if (!isValid) {
        console.error('[Unipile Webhook] Signature verification failed');
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      console.warn('[Webhook Auth] Webhook secret not configured. Proceeding without signature verification.');
    }

    let event: UnipileEvent;
    try {
      event = JSON.parse(rawBody) as UnipileEvent;
    } catch {
      console.error('[Unipile Webhook] Failed to parse raw body:', rawBody);
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const eventType = event?.event || event?.event_type || event?.type;
    if (!event || !eventType) {
      // Unipile verification ping or empty body
      return NextResponse.json({ success: true });
    }

    try {
      // 1. Find workspace using the unipile account id in the webhook event
      const unipileAccountId = event.account_id || event.payload?.account_id || event.payload?.id;
      let workspaceId = '';
      if (unipileAccountId) {
        workspaceId = await CampaignModel.getWorkspaceIdByLinkedInUnipileAccountId(unipileAccountId) || '';
      }

      // 2. Handle connection acceptance / new relation
      if (eventType === 'new_relation' || eventType === 'relation.request.accept' || eventType === 'connection.accepted') {
        const providerId = event.user_provider_id || event.payload?.user_id || event.user_id;
        if (providerId && workspaceId) {
          const contacts = await CampaignModel.getContactsByUnipileInfo(null, providerId, workspaceId);
          for (const contact of contacts) {
            await CampaignModel.updateContactConnectionStatus(contact.id, 'connected');
            await CampaignModel.accelerateConditionsByContactId(contact.id, workspaceId);
          }
        }
      }

      // 3. Handle messages received (replies)
      if (eventType === 'message_received' || eventType === 'message.new' || eventType === 'message.created') {
        const isSender = event.payload?.is_sender !== undefined ? event.payload.is_sender : event.is_sender;
        const chatId = event.payload?.chat_id || event.chat_id;

        if (isSender === false && chatId && workspaceId) {
          let senderProviderId = event.payload?.sender_id || event.payload?.user_id;
          if (!senderProviderId) {
            const attendees = event.payload?.attendees || event.attendees;
            if (Array.isArray(attendees)) {
              const sender = attendees.find((a: Attendee) => a.attendee_provider_id || a.user_id);
              senderProviderId = sender?.attendee_provider_id || sender?.user_id;
            }
          }

          const progressEntries = await CampaignModel.getCampaignProgressByUnipileInfo(chatId, senderProviderId || '', workspaceId);
          const now = new Date();
          for (const entry of progressEntries) {
            await CampaignModel.updateProgressStatus(entry.id, { repliedAt: now });
          }

          if (progressEntries.length > 0) {
            const contacts = await CampaignModel.getContactsByUnipileInfo(chatId, senderProviderId || '', workspaceId);
            for (const contact of contacts) {
              await CampaignModel.accelerateConditionsByContactId(contact.id, workspaceId);
            }
          }
        }
      }

      // 4. Handle message seen/updated
      if (eventType === 'message_updated' || eventType === 'message.update' || eventType === 'message.updated') {
        const isSender = event.payload?.is_sender !== undefined ? event.payload.is_sender : event.is_sender;
        const seen = event.payload?.seen !== undefined ? event.payload.seen : event.seen;
        const chatId = event.payload?.chat_id || event.chat_id;

        if (isSender && seen && chatId && workspaceId) {
          let readerProviderId = event.payload?.sender_id || event.payload?.user_id;
          if (!readerProviderId) {
            const attendees = event.payload?.attendees || event.attendees;
            if (Array.isArray(attendees)) {
              const reader = attendees.find((a: Attendee) => a.attendee_provider_id || a.user_id);
              readerProviderId = reader?.attendee_provider_id || reader?.user_id;
            }
          }

          const progressEntries = await CampaignModel.getCampaignProgressByUnipileInfo(chatId, readerProviderId || '', workspaceId);
          const now = new Date();
          for (const entry of progressEntries) {
            await CampaignModel.updateProgressStatus(entry.id, { openedAt: now });
          }

          if (progressEntries.length > 0) {
            const contacts = await CampaignModel.getContactsByUnipileInfo(chatId, readerProviderId || '', workspaceId);
            for (const contact of contacts) {
              await CampaignModel.accelerateConditionsByContactId(contact.id, workspaceId);
            }
          }
        }
      }

      // 5. Handle accounts disconnecting
      if (
        eventType === 'account_disconnected' ||
        eventType === 'account_error' ||
        eventType === 'account.status.disconnected' ||
        eventType === 'account.status.errored' ||
        eventType === 'account.status.paused' ||
        eventType === 'account.disconnected'
      ) {
        if (unipileAccountId) {
          await CampaignModel.updateLinkedInAccountStatus(unipileAccountId, 'disconnected');
        }
      }

      return NextResponse.json({ success: true });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('[Unipile Webhook] Error processing event:', errMsg);
      return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
    }
  }
}
