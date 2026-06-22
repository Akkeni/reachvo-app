import { WarmupWebhookController } from '@/backend/controllers/warmup-webhook.controller';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  return WarmupWebhookController.handleMailgunInbound(request);
}
