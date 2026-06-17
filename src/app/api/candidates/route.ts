import { withAuth } from '@/lib/middleware/auth.middleware';
import { CandidateController } from '@/backend/controllers/candidate.controller';
import { NextResponse } from 'next/server';

export const GET = withAuth(async (request, { workspaceId }) => {
  return CandidateController.handleListRequest(workspaceId, request.url);
});

export const POST = withAuth(async (request, { workspaceId }) => {
  try {
    const body = await request.json();
    return CandidateController.handleActionRequest(workspaceId, body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
});
