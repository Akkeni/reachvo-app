import { NextResponse } from 'next/server';
import { WarmupWebhookService } from '../services/warmup-webhook.service';
import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

export class WarmupWebhookController {
  static async handleMailgunInbound(request: Request) {
    try {
      const formData = await request.formData();

      // Extract signature headers
      const token = formData.get('token') as string || (formData.get('signature') ? (JSON.parse(formData.get('signature') as string) || {}).token : null);
      const timestamp = formData.get('timestamp') as string || (formData.get('signature') ? (JSON.parse(formData.get('signature') as string) || {}).timestamp : null);
      const signature = formData.get('signature') as string || (formData.get('signature') ? (JSON.parse(formData.get('signature') as string) || {}).signature : null);

      if (timestamp && token && signature) {
        let isSignatureValid = false;
        try {
          isSignatureValid = WarmupWebhookService.verifySignature(timestamp, token, signature);
        } catch (err: any) {
          console.error('[WarmupWebhook] Signature check config error:', err.message);
          return NextResponse.json({ error: err.message }, { status: 500 });
        }

        if (!isSignatureValid) {
          console.warn('[WarmupWebhook] Invalid Mailgun webhook signature');
          return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
        }

        const isDuplicate = await WarmupWebhookService.checkAndMarkDuplicate(token);
        if (isDuplicate) {
          return NextResponse.json({ received: true, duplicate: true });
        }
      }

      const messageHeadersStr = formData.get('message-headers') as string;
      if (!messageHeadersStr) {
        return NextResponse.json({ received: true, warning: 'Missing message-headers' });
      }

      const senderEmail = (formData.get('sender') as string || '').toLowerCase().trim();
      const recipientEmail = (formData.get('recipient') as string || '').toLowerCase().trim();
      const subject = formData.get('subject') as string || '';
      const body = formData.get('body-plain') as string || '';
      const messageId = formData.get('Message-Id') as string || '';

      const result = await WarmupWebhookService.processWebhookPayload({
        senderEmail,
        recipientEmail,
        messageHeadersStr,
        subject,
        body,
        messageId,
      });

      return NextResponse.json({ received: true, ...result });

    } catch (error: any) {
      console.error('[WarmupWebhook] Critical error in webhook controller:', sanitizeLogErrorMessage(error.message || String(error)));
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  }
}
