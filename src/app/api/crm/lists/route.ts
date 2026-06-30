import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth.middleware';
import { CrmController } from '@/backend/controllers/crm.controller';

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

  return CrmController.createContactList(workspaceId, userId, body);
});

export const GET = withAuth(async (request, context) => {
  const { workspaceId, userId } = context;
  return CrmController.getContactLists(workspaceId, userId);
});
