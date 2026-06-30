import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth.middleware';
import { CrmController } from '@/backend/controllers/crm.controller';

export const GET = withAuth<{ id: string }>(async (request, context) => {
  const { workspaceId } = context;
  const listId = context.params.id;
  return CrmController.getContactListContacts(workspaceId, listId);
});
