import { withAuth } from '@/lib/middleware/auth.middleware';
import { CompetitorController } from '@/backend/controllers/competitor.controller';
import { NextResponse } from 'next/server';

export const GET = withAuth(async (request, { workspaceId }) => {
  return CompetitorController.handleListRequest(workspaceId, request.url);
});

export const POST = withAuth(async (request, { workspaceId }) => {
  try {
    const body = await request.json();
    return CompetitorController.handleTrackRequest(workspaceId, body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
});
