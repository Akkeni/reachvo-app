import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth.middleware';
import { LinkedinImportController } from '@/backend/controllers/linkedin-import.controller';

export const POST = withAuth(async (request, context) => {
  const { workspaceId, userId } = context;

  let body: any = {};
  try {
    if (request.headers.get('content-type')?.includes('application/json')) {
      body = await request.json();
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  return LinkedinImportController.importLinkedInLeads(workspaceId, userId, body);
});
