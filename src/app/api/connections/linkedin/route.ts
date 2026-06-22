import { withAuth } from '@/lib/middleware/auth.middleware';
import { ConnectionController } from '@/backend/controllers/connection.controller';

export const GET = withAuth(async (request, context) => {
  const { searchParams } = new URL(request.url);
  if (searchParams.get('status') === 'true') {
    return ConnectionController.handleGetLinkedInStatus(request, context);
  }
  return ConnectionController.handleGetLinkedInAccounts(request, context);
});

export const POST = withAuth(async (request, context) => {
  return ConnectionController.handleLinkedInConnect(request, context);
});

export const PATCH = withAuth(async (request, context) => {
  return ConnectionController.handleUpdateLinkedInSettings(request, context);
});

export const DELETE = withAuth(async (request, context) => {
  return ConnectionController.handleLinkedInDisconnect(request, context);
});
