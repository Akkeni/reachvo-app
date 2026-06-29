import { withAuth } from '@/lib/middleware/auth.middleware';
import { LinkedInConnectionController } from '@/backend/controllers/linkedin-connection.controller';

export const GET = withAuth(async (request, context) => {
  const { searchParams } = new URL(request.url);
  if (searchParams.get('status') === 'true') {
    return LinkedInConnectionController.handleGetLinkedInStatus(request, context);
  }
  return LinkedInConnectionController.handleGetLinkedInAccounts(request, context);
});

export const POST = withAuth(async (request, context) => {
  return LinkedInConnectionController.handleLinkedInConnect(request, context);
});

export const PATCH = withAuth(async (request, context) => {
  return LinkedInConnectionController.handleUpdateLinkedInSettings(request, context);
});

export const DELETE = withAuth(async (request, context) => {
  return LinkedInConnectionController.handleLinkedInDisconnect(request, context);
});
