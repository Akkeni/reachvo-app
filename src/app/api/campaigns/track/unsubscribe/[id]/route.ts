import { NextRequest } from 'next/server';
import { CampaignController } from '@/backend/controllers/campaign.controller';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return CampaignController.trackUnsubscribe(id);
}
