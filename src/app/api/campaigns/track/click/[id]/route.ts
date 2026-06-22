import { NextRequest } from 'next/server';
import { CampaignController } from '@/backend/controllers/campaign.controller';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url).searchParams.get('url') || undefined;
  return CampaignController.trackClick(id, url);
}
