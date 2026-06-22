import { withAuth } from '@/lib/middleware/auth.middleware';
import { ConnectionController } from '@/backend/controllers/connection.controller';

export const GET = withAuth(async (request, context) => {
  return ConnectionController.handleGetEmailAccounts(request, context);
});

export const POST = withAuth(async (request, context) => {
  return ConnectionController.handleEmailConnect(request, context);
});

export const PATCH = withAuth(async (request, context) => {
  return ConnectionController.handleUpdateEmailSettings(request, context);
});

export const DELETE = withAuth(async (request, context) => {
  return ConnectionController.handleEmailDisconnect(request, context);
});
