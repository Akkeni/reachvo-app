import { withAuth } from '@/lib/middleware/auth.middleware';
import { EmailConnectionController } from '@/backend/controllers/email-connection.controller';

export const GET = withAuth(async (request, context) => {
  return EmailConnectionController.handleGetEmailAccounts(request, context);
});

export const POST = withAuth(async (request, context) => {
  return EmailConnectionController.handleEmailConnect(request, context);
});

export const PATCH = withAuth(async (request, context) => {
  return EmailConnectionController.handleUpdateEmailSettings(request, context);
});

export const DELETE = withAuth(async (request, context) => {
  return EmailConnectionController.handleEmailDisconnect(request, context);
});
