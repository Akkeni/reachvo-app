import { NextRequest } from 'next/server';
import { UnipileWebhookController } from '@/backend/controllers/unipile-webhook.controller';

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  return UnipileWebhookController.handleWebhook(rawBody, request.headers);
}
